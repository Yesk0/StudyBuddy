"""Five personal candidates adapted to every real student (app/modules/bots/adaptation.py)."""

from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.email import mailer
from app.modules.bots import service as bots
from app.modules.bots.adaptation import Student, choose_fits
from app.modules.bots.personas import CANDIDATE_TYPES
from app.modules.matching.service import formats_compatible, score
from app.modules.study_sessions.reminders import send_due_reminders
from app.modules.users.models import User
from tests.conftest import profile_payload
from tests.test_bots import act, next_local, run

IT = ["Python Programming", "Java", "C++", "Database Systems"]
MATHS = ["Mathematics", "Statistics", "Linear Algebra"]


@pytest.fixture
def adaptive(client: TestClient) -> TestClient:
    run(bots.seed)
    bots.enable_adaptation()
    return client


def matches(client: TestClient, student: dict) -> list[dict]:
    return client.get("/api/matches", headers=student["headers"]).json()


def candidates(client: TestClient, student: dict) -> list[dict]:
    return [m for m in matches(client, student) if m["is_bot"]]


def own_ids(owner_id: int) -> dict[int, int]:
    """Slot -> user id of the owner's personal candidates."""
    users = run(lambda s: s.scalars(select(User).where(User.bot_owner_id == owner_id))).all()
    return {user.bot_slot: user.id for user in users}


def expected_score(client: TestClient, student: dict, candidate: dict) -> int:
    """What the matching formula gives, recomputed independently from both profiles."""
    me = student["profile"]
    other = public(client, student, candidate["user_id"])
    mine = {c.lower() for c in me["courses"]}
    shared_courses = [c for c in other["courses"] if c.lower() in mine]
    shared_days = [d for d in me["study_days"] if d in other["study_days"]]
    return score(
        len(me["courses"]),
        len(shared_courses),
        len(me["study_days"]),
        len(shared_days),
        formats_compatible(me["study_format"], other["study_format"]),
    )


def student(make_user, email: str, **profile) -> dict:
    user = make_user(email, **profile)
    user["profile"] = profile_payload(**profile)
    return user


def public(client: TestClient, viewer: dict, user_id: int) -> dict:
    return client.get(f"/api/profiles/{user_id}", headers=viewer["headers"]).json()


# --- Planning (pure) -----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("courses", "days", "study_format"),
    [
        (IT, ["mon", "wed", "fri"], "online"),
        (IT, ["mon", "wed"], "online"),
        (MATHS, ["mon", "wed"], "in_person"),
        (MATHS, ["tue", "thu"], "either"),
        (["Databases", "Algorithms"], ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], "either"),
        ([f"Course {i}" for i in range(6)], ["mon", "tue", "wed", "thu", "fri"], "online"),
    ],
)
def test_planned_fits_land_in_the_target_ranges(courses, days, study_format):
    fits = choose_fits(Student(tuple(courses), tuple(days), study_format, (), "CS", 2))
    ranges = {c.slot: c.score_range for c in CANDIDATE_TYPES}
    for slot in (1, 2, 3, 4):
        low, high = ranges[slot]
        assert low <= fits[slot].score <= high, (slot, fits[slot])
        assert fits[slot].shared_courses >= 1
    assert fits[1].score > fits[2].score > fits[3].score > fits[4].score
    assert fits[5].shared_courses == 0  # never listed: no shared course
    assert fits[2].compatible


def test_one_course_students_hit_the_limit_of_the_formula():
    """With one course any shared course alone is worth 60, so type 4 can't go below it.
    The formula stays as it is; the order is still best first."""
    fits = choose_fits(Student(("Physics I",), ("mon",), "online", (), "Physics", 1))
    assert [fits[slot].score for slot in (1, 2, 3, 4)] == [100, 70, 60, 60]


# --- Scenarios from the requirements ---------------------------------------------------------


def test_scenario_a_it_student_gets_four_listed_candidates(adaptive, make_user):
    ann = student(
        make_user,
        "ann@kbtu.kz",
        courses=IT,
        study_days=["mon", "wed", "fri"],
        study_format="online",
    )
    found = candidates(adaptive, ann)
    # Types 1-4 share a course; type 5 shares none and is never listed.
    assert len(found) == 4
    assert len({m["user_id"] for m in found}) == 4
    ids = own_ids(ann["id"])
    assert [m["user_id"] for m in found] == [ids[1], ids[2], ids[3], ids[4]]
    assert found[0]["score"] >= 85 and found[0]["shared_courses"] == sorted(IT)
    for match in found:
        assert match["score"] == expected_score(adaptive, ann, match)
    assert [m["score"] for m in found] == sorted((m["score"] for m in found), reverse=True)
    # Community students are not matching candidates: five candidates in total, four listed.
    assert len(ids) == 5


def test_scenario_b_new_courses_replace_the_old_recommendations(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT, study_days=["mon", "wed"])
    before = {m["user_id"] for m in candidates(adaptive, ann)}

    ann["profile"] = profile_payload(courses=MATHS, study_days=["mon", "wed"])
    adaptive.put("/api/profiles/me", headers=ann["headers"], json=ann["profile"])
    after = candidates(adaptive, ann)

    assert {m["user_id"] for m in after} == before  # the same five people, adapted
    assert len(after) == len({m["user_id"] for m in after})
    assert after[0]["shared_courses"] == sorted(MATHS)
    for match in after:
        assert set(match["shared_courses"]) <= set(MATHS)
        assert match["score"] == expected_score(adaptive, ann, match)


def test_scenario_c_schedule_change_keeps_requests_and_messages(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT, study_days=["mon", "wed"])
    best = candidates(adaptive, ann)[0]
    adaptive.post("/api/requests", headers=ann["headers"], json={"receiver_id": best["user_id"]})
    act()
    [chat] = adaptive.get("/api/connections", headers=ann["headers"]).json()
    url = f"/api/connections/{chat['id']}/messages"
    adaptive.post(url, headers=ann["headers"], json={"body": "When are you free?"})
    act()
    history = adaptive.get(url, headers=ann["headers"]).json()
    assert "Monday" in history[-1]["body"]

    ann["profile"] = profile_payload(courses=IT, study_days=["tue", "thu"])
    adaptive.put("/api/profiles/me", headers=ann["headers"], json=ann["profile"])

    best_after = candidates(adaptive, ann)[0]
    assert best_after["user_id"] == best["user_id"]
    assert best_after["shared_days"] == ["tue", "thu"]
    assert best_after["status"] == "connected"
    assert adaptive.get(url, headers=ann["headers"]).json()[: len(history)] == history
    adaptive.post(url, headers=ann["headers"], json={"body": "When are you free now?"})
    act()
    assert "Tuesday" in adaptive.get(url, headers=ann["headers"]).json()[-1]["body"]


def test_scenario_d_format_change_is_scored_again(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT, study_format="online")
    online = {m["user_id"]: m for m in candidates(adaptive, ann)}

    ann["profile"] = profile_payload(courses=IT, study_format="in_person")
    adaptive.put("/api/profiles/me", headers=ann["headers"], json=ann["profile"])
    offline = candidates(adaptive, ann)

    assert {m["user_id"] for m in offline} == set(online)
    assert offline[0]["study_format"] == "in_person"
    for match in offline:
        assert match["score"] == expected_score(adaptive, ann, match)
    # Ann's own profile is never touched by the adaptation.
    me = adaptive.get("/api/profiles/me", headers=ann["headers"]).json()
    assert me["study_format"] == "in_person" and me["courses"] == sorted(IT)


def test_scenario_e_two_students_get_their_own_candidates(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT, study_days=["mon", "wed"])
    bob = student(
        make_user, "bob@kbtu.kz", courses=MATHS, study_days=["tue", "thu"], study_format="in_person"
    )
    ann_ids, bob_ids = set(own_ids(ann["id"]).values()), set(own_ids(bob["id"]).values())
    assert len(ann_ids) == len(bob_ids) == 5 and not ann_ids & bob_ids

    ann_seen = {m["user_id"] for m in candidates(adaptive, ann)}
    bob_seen = {m["user_id"] for m in candidates(adaptive, bob)}
    assert ann_seen <= ann_ids and bob_seen <= bob_ids

    # Bob's change does not move Ann's results.
    ann_before = matches(adaptive, ann)
    adaptive.put(
        "/api/profiles/me", headers=bob["headers"], json=profile_payload(courses=["Physics I"])
    )
    assert matches(adaptive, ann) == ann_before

    # Nobody can reach another student's candidate.
    foreign = next(iter(bob_ids))
    response = adaptive.post("/api/requests", headers=ann["headers"], json={"receiver_id": foreign})
    assert response.status_code == 404
    assert adaptive.get(f"/api/profiles/{foreign}", headers=ann["headers"]).status_code == 404

    # Requests and chats stay apart.
    best = candidates(adaptive, ann)[0]["user_id"]
    adaptive.post("/api/requests", headers=ann["headers"], json={"receiver_id": best})
    act()
    assert len(adaptive.get("/api/connections", headers=ann["headers"]).json()) == 1
    bob_chats = adaptive.get("/api/connections", headers=bob["headers"]).json()
    assert all(chat["partner"]["user_id"] in bob_ids for chat in bob_chats)


def test_scenario_f_no_profile_no_scores(adaptive, make_user):
    ann = make_user("ann@kbtu.kz", with_profile=False)
    response = adaptive.get("/api/matches", headers=ann["headers"])
    assert response.status_code == 409
    assert response.json()["detail"] == "Complete your study profile first"
    assert own_ids(ann["id"]) == {}


def test_candidates_stay_the_same_on_restart_and_reload(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT)
    first = matches(adaptive, ann)
    assert matches(adaptive, ann) == first  # reloading the page changes nothing
    assert run(bots.seed) == 0  # a restart creates nobody new...
    assert matches(adaptive, ann) == first  # ...and adapts nobody differently
    users = run(lambda s: s.scalars(select(User).where(User.bot_owner_id == ann["id"]))).all()
    assert len(users) == 5


def test_students_from_before_get_candidates_on_start(client, make_user):
    ann = make_user("ann@kbtu.kz", courses=IT)  # adaptation not running yet
    assert own_ids(ann["id"]) == {}
    run(bots.seed)
    assert set(own_ids(ann["id"])) == {1, 2, 3, 4, 5}


def test_candidate_profile_is_public_without_email(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT)
    best = candidates(adaptive, ann)[0]
    profile = public(adaptive, ann, best["user_id"])
    assert profile["full_name"] == best["full_name"]
    assert profile["university"] == "KBTU"
    assert profile["about"] and profile["study_style"] and profile["study_times"]
    assert "email" not in profile
    assert public(adaptive, ann, 999999) == {"detail": "Student not found"}


# --- The full walk-through -----------------------------------------------------------------


def test_full_walk_through_with_the_best_candidate(adaptive, make_user):
    ann = student(
        make_user,
        "ann@kbtu.kz",
        courses=["Python Programming", "Database Systems"],
        study_days=["mon", "wed", "fri"],
        study_format="online",
    )
    best = candidates(adaptive, ann)[0]
    assert public(adaptive, ann, best["user_id"])["full_name"] == best["full_name"]

    # Request -> accepted with a greeting.
    request = adaptive.post(
        "/api/requests",
        headers=ann["headers"],
        json={"receiver_id": best["user_id"], "course": "Python Programming"},
    ).json()
    act()
    [sent] = adaptive.get(
        "/api/requests", headers=ann["headers"], params={"box": "outgoing"}
    ).json()
    assert sent["id"] == request["id"] and sent["status"] == "accepted"
    url = f"/api/connections/{sent['connection_id']}"
    assert (
        "Python Programming"
        in adaptive.get(f"{url}/messages", headers=ann["headers"]).json()[-1]["body"]
    )

    # Chat with a context reply.
    adaptive.post(
        f"{url}/messages",
        headers=ann["headers"],
        json={"body": "Would you like to study Python together?"},
    )
    act()
    reply = adaptive.get(f"{url}/messages", headers=ann["headers"]).json()[-1]["body"]
    assert reply.startswith("Hey! Sure, that sounds great. I'm available on Monday")

    # A session on one of the shared days is accepted, with a reminder for Ann only.
    proposal = adaptive.post(
        f"{url}/sessions",
        headers=ann["headers"],
        json={
            "title": "Python lab",
            "starts_at": next_local("wed", 19),
            "duration_minutes": 60,
            "format": "online",
        },
    ).json()
    act()
    [item] = adaptive.get("/api/sessions", headers=ann["headers"]).json()
    assert item["id"] == proposal["id"] and item["status"] == "accepted"
    mailer.outbox.clear()
    run(
        lambda s: send_due_reminders(
            s, datetime.fromisoformat(item["starts_at"]) - timedelta(hours=2)
        )
    )
    assert {email.to for email in mailer.outbox} == {"ann@kbtu.kz"}

    # A group Ann creates gets a join request from one of her candidates, then a hello.
    group = adaptive.post(
        "/api/groups",
        headers=ann["headers"],
        json={"name": "Python lab group", "course": "Python Programming", "max_members": 4},
    ).json()
    act()
    detail = adaptive.get(f"/api/groups/{group['id']}", headers=ann["headers"]).json()
    [join] = detail["pending_requests"]
    assert join["user"]["user_id"] in own_ids(ann["id"]).values()
    adaptive.post(f"/api/group-requests/{join['id']}/accept", headers=ann["headers"])
    act()
    chat = adaptive.get(f"/api/groups/{group['id']}/messages", headers=ann["headers"]).json()
    assert chat[-1]["body"].startswith("Thanks for adding me!")
    adaptive.post(
        f"/api/groups/{group['id']}/messages", headers=ann["headers"], json={"body": "Thanks!"}
    )
    act()
    assert (
        adaptive.get(f"/api/groups/{group['id']}/messages", headers=ann["headers"])
        .json()[-1]["body"]
        .startswith("Anytime")
    )
    assert act() == 0  # nothing more to say: no loops

    # A forum post gets a comment from one of Ann's candidates.
    post = adaptive.post(
        "/api/forum/posts",
        headers=ann["headers"],
        json={"title": "SQL joins practice", "body": "Anyone?", "course": "Database Systems"},
    ).json()
    act()
    [comment] = adaptive.get(f"/api/forum/posts/{post['id']}", headers=ann["headers"]).json()[
        "comments"
    ]
    assert comment["author"]["user_id"] in own_ids(ann["id"]).values()

    # Everything is still there when read again (a reload).
    assert len(adaptive.get("/api/connections", headers=ann["headers"]).json()) >= 1
    assert (
        adaptive.get(f"/api/groups/{group['id']}", headers=ann["headers"]).json()["member_count"]
        == 2
    )
    assert (
        adaptive.get(f"/api/forum/posts/{post['id']}", headers=ann["headers"]).json()[
            "comment_count"
        ]
        == 1
    )


def test_first_invitation_comes_from_type_two_and_leaves_the_best_fit_free(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT)
    act()
    [invitation] = adaptive.get("/api/requests", headers=ann["headers"]).json()
    ids = own_ids(ann["id"])
    assert invitation["sender"]["user_id"] == ids[2]
    best = candidates(adaptive, ann)[0]
    assert best["user_id"] == ids[1] and best["status"] == "none"
    response = adaptive.post("/api/requests", headers=ann["headers"], json={"receiver_id": ids[1]})
    assert response.status_code == 201


def test_candidates_decline_sessions_on_days_they_are_busy(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=IT, study_days=["mon", "wed"])
    best = candidates(adaptive, ann)[0]
    adaptive.post("/api/requests", headers=ann["headers"], json={"receiver_id": best["user_id"]})
    act()
    [chat] = adaptive.get("/api/connections", headers=ann["headers"]).json()
    url = f"/api/connections/{chat['id']}"
    body = {
        "title": "x",
        "starts_at": next_local("sat", 12),
        "duration_minutes": 60,
        "format": "online",
    }
    proposal = adaptive.post(f"{url}/sessions", headers=ann["headers"], json=body).json()
    act()
    sessions = adaptive.get(
        "/api/sessions", headers=ann["headers"], params={"scope": "past"}
    ).json()
    assert [s["status"] for s in sessions if s["id"] == proposal["id"]] == ["declined"]
    assert (
        adaptive.get(f"{url}/messages", headers=ann["headers"])
        .json()[-1]["body"]
        .startswith("Sorry, I can't make it on Saturday")
    )


def test_community_students_are_not_matching_candidates(adaptive, make_user):
    ann = student(make_user, "ann@kbtu.kz", courses=["Databases", "Algorithms and Data Structures"])
    names = {m["full_name"] for m in matches(adaptive, ann)}
    assert not names & {"Aigerim Sarsenbayeva", "Daniyar Akhmetov", "Arman Bekov"}
    # Their groups and posts are still part of the community.
    assert adaptive.get("/api/groups", headers=ann["headers"]).json()
    assert adaptive.get("/api/forum/posts", headers=ann["headers"]).json()
