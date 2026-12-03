"""The group owner invites students; they accept, decline or ignore."""

from collections import Counter

from tests.conftest import requires_postgres
from tests.test_bots import act, run
from tests.test_groups_forum import create_group


def invite(client, owner, group, student):
    return client.post(
        f"/api/groups/{group['id']}/invites",
        headers=owner["headers"],
        json={"user_id": student["id"]},
    )


def answer(client, student, invite_id, action):
    return client.post(f"/api/group-invites/{invite_id}/{action}", headers=student["headers"])


def pending(client, student):
    return client.get("/api/group-invites", headers=student["headers"]).json()


def detail(client, viewer, group):
    return client.get(f"/api/groups/{group['id']}", headers=viewer["headers"]).json()


def test_invite_accept_flow(client, make_user):
    ann = make_user("ann@kbtu.kz")
    bob = make_user("bob@kbtu.kz")
    group = create_group(client, ann)

    response = invite(client, ann, group, bob)
    assert response.status_code == 201, response.text
    [waiting] = response.json()["pending_invites"]
    assert waiting["user"]["user_id"] == bob["id"] and waiting["status"] == "pending"
    # Only the owner sees who was invited.
    assert detail(client, bob, group)["pending_invites"] == []

    [mine] = pending(client, bob)
    assert mine["group_name"] == group["name"] and mine["course"] == "Databases"
    assert mine["invited_by"]["user_id"] == ann["id"] and mine["member_count"] == 1

    joined = answer(client, bob, mine["id"], "accept").json()
    assert joined["is_member"] and joined["member_count"] == 2
    assert pending(client, bob) == []
    assert detail(client, ann, group)["pending_invites"] == []
    assert bob["id"] in [m["user_id"] for m in detail(client, ann, group)["members"]]
    # Answered once.
    assert answer(client, bob, mine["id"], "accept").status_code == 409


def test_decline_blocks_a_second_invitation(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    group = create_group(client, ann)
    invite(client, ann, group, bob)
    [mine] = pending(client, bob)
    declined = answer(client, bob, mine["id"], "decline").json()
    assert declined["is_member"] is False
    assert pending(client, bob) == []
    again = invite(client, ann, group, bob)
    assert again.status_code == 409
    assert "declined" in again.json()["detail"]


def test_owner_can_withdraw_an_invitation(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    group = create_group(client, ann)
    [waiting] = invite(client, ann, group, bob).json()["pending_invites"]

    assert answer(client, bob, waiting["id"], "cancel").status_code == 403
    cancelled = answer(client, ann, waiting["id"], "cancel")
    assert cancelled.status_code == 200 and cancelled.json()["pending_invites"] == []
    assert pending(client, bob) == []
    assert answer(client, bob, waiting["id"], "accept").status_code == 409
    # Withdrawn, not declined: the owner may ask again.
    assert invite(client, ann, group, bob).status_code == 201


def test_only_the_invited_student_can_answer(client, make_user):
    ann, bob, cat = (make_user(f"{n}@kbtu.kz") for n in ("ann", "bob", "cat"))
    group = create_group(client, ann)
    [waiting] = invite(client, ann, group, bob).json()["pending_invites"]
    assert answer(client, cat, waiting["id"], "accept").status_code == 404
    assert answer(client, ann, waiting["id"], "accept").status_code == 403
    assert answer(client, bob, 999999, "accept").status_code == 404
    assert pending(client, cat) == []


def test_invitation_rules(client, make_user):
    ann, bob, cat = (make_user(f"{n}@kbtu.kz") for n in ("ann", "bob", "cat"))
    group = create_group(client, ann)

    assert invite(client, bob, group, cat).status_code == 403  # not the owner
    assert invite(client, ann, group, ann).status_code == 400  # herself
    unknown = client.post(
        f"/api/groups/{group['id']}/invites", headers=ann["headers"], json={"user_id": 999999}
    )
    assert unknown.status_code == 404
    assert (
        client.post(
            "/api/groups/999999/invites", headers=ann["headers"], json={"user_id": bob["id"]}
        ).status_code
        == 404
    )

    assert invite(client, ann, group, bob).status_code == 201
    assert invite(client, ann, group, bob).status_code == 409  # already invited

    # A member can't be invited again.
    [mine] = pending(client, bob)
    answer(client, bob, mine["id"], "accept")
    assert invite(client, ann, group, bob).status_code == 409

    # A student who asked to join is answered through the request, and the other way round.
    client.post(f"/api/groups/{group['id']}/join", headers=cat["headers"], json={"message": ""})
    refused = invite(client, ann, group, cat)
    assert refused.status_code == 409 and "asked to join" in refused.json()["detail"]


def test_invited_student_cannot_also_ask_to_join(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    group = create_group(client, ann)
    invite(client, ann, group, bob)
    response = client.post(
        f"/api/groups/{group['id']}/join", headers=bob["headers"], json={"message": ""}
    )
    assert response.status_code == 409 and "invited you" in response.json()["detail"]


def test_group_size_is_respected(client, make_user):
    ann, bob, cat, dan = (make_user(f"{n}@kbtu.kz") for n in ("ann", "bob", "cat", "dan"))
    group = create_group(client, ann, max_members=3)
    invite(client, ann, group, bob)
    invite(client, ann, group, cat)
    [for_bob, for_cat] = sorted(
        (i for s in (bob, cat) for i in pending(client, s)), key=lambda i: i["id"]
    )
    assert answer(client, bob, for_bob["id"], "accept").status_code == 200
    assert answer(client, cat, for_cat["id"], "accept").status_code == 200
    assert detail(client, ann, group)["member_count"] == 3
    assert invite(client, ann, group, dan).status_code == 409  # full

    # Three invitations were open for two places: the third student finds the group full.
    other = create_group(client, ann, name="Second squad", max_members=3)
    eve, fay, gus = (make_user(f"{n}@kbtu.kz") for n in ("eve", "fay", "gus"))
    for student in (eve, fay, gus):
        invite(client, ann, other, student)
    for student in (eve, fay):
        [item] = pending(client, student)
        assert answer(client, student, item["id"], "accept").status_code == 200
    [left] = pending(client, gus)
    assert answer(client, gus, left["id"], "accept").status_code == 409


def test_groups_per_student_are_limited(client, make_user):
    owner, bob = make_user("owner@kbtu.kz"), make_user("bob@kbtu.kz")
    groups = [create_group(client, owner, name=f"Squad number {i}") for i in range(2)]
    for group in groups:
        invite(client, owner, group, bob)
    # Bob is already in ten groups through other owners.
    for i in range(10):
        other = make_user(f"o{i}@kbtu.kz")
        extra = create_group(client, other, name=f"Other squad {i}")
        invite(client, other, extra, bob)
    invites = pending(client, bob)
    results = [answer(client, bob, item["id"], "accept").status_code for item in reversed(invites)]
    assert results.count(200) == 10 and results.count(409) == 2


def test_invitations_are_private_between_students(client, make_user):
    ann, bob, cat = (make_user(f"{n}@kbtu.kz") for n in ("ann", "bob", "cat"))
    group = create_group(client, ann)
    invite(client, ann, group, bob)
    assert pending(client, cat) == []
    assert len(pending(client, bob)) == 1
    # Leaving (and deleting the last group) removes open invitations with it.
    client.post(f"/api/groups/{group['id']}/leave", headers=ann["headers"])
    assert pending(client, bob) == []


def test_candidate_cannot_be_invited_by_someone_else(client, make_user):
    from app.modules.bots import service as bots

    run(bots.seed)
    bots.enable_adaptation()
    ann = make_user("ann@kbtu.kz", courses=["Databases", "Python Programming"])
    bob = make_user("bob@kbtu.kz", courses=["Databases"])
    own = [m for m in client.get("/api/matches", headers=ann["headers"]).json() if m["is_bot"]]
    group = create_group(client, bob)
    foreign = {"id": own[0]["user_id"]}
    assert invite(client, bob, group, foreign).status_code == 404


def test_candidates_accept_invitations_and_say_hello(client, make_user):
    from app.modules.bots import service as bots

    run(bots.seed)
    bots.enable_adaptation()
    ann = make_user("ann@kbtu.kz", courses=["Databases", "Python Programming"])
    group = create_group(client, ann, name="Python and SQL", max_members=4)
    candidates = [
        m for m in client.get("/api/matches", headers=ann["headers"]).json() if m["is_bot"]
    ]
    candidate = {"id": candidates[0]["user_id"]}

    assert invite(client, ann, group, candidate).status_code == 201
    act()
    info = detail(client, ann, group)
    assert candidate["id"] in [m["user_id"] for m in info["members"]]
    assert info["pending_invites"] == []
    chat = client.get(f"/api/groups/{group['id']}/messages", headers=ann["headers"]).json()
    assert chat[-1]["sender_id"] == candidate["id"]
    assert chat[-1]["body"].startswith("Thanks for adding me!")
    assert act() == 0  # nothing else to say: no repeated greetings


@requires_postgres
def test_invitations_for_the_last_place_at_once(client, make_user):
    import asyncio

    import httpx

    from app.main import app

    ann = make_user("ann@kbtu.kz")
    group = create_group(client, ann, max_members=3)
    students = [make_user(f"s{i}@kbtu.kz") for i in range(3)]
    ids = []
    for student in students:
        invite(client, ann, group, student)
        ids.append((student, pending(client, student)[0]["id"]))
    client.post(  # one place is taken by the owner, one by this student
        f"/api/group-invites/{ids[0][1]}/accept", headers=ids[0][0]["headers"]
    )

    async def accept_all() -> list[int]:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as http:
            responses = await asyncio.gather(
                *(
                    http.post(f"/api/group-invites/{i}/accept", headers=s["headers"])
                    for s, i in ids[1:]
                )
            )
        return [r.status_code for r in responses]

    assert Counter(asyncio.run(accept_all())) == {200: 1, 409: 1}
    assert detail(client, ann, group)["member_count"] == 3
