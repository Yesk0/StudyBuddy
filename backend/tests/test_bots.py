import asyncio
from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import SessionFactory
from app.core.security import create_access_token
from app.core.time import utcnow
from app.modules.bots import service as bots
from app.modules.bots.personas import GROUPS, PERSONAS, POSTS
from app.modules.bots.replies import chat_reply
from app.modules.profiles.schemas import WEEK_ORDER
from app.modules.users.models import User


def run[T](action: Callable[[AsyncSession], Awaitable[T]]) -> T:
    async def _run() -> T:
        async with SessionFactory() as session:
            return await action(session)

    return asyncio.run(_run())


def act() -> int:
    # Far enough in the future that every reply and invitation delay has passed.
    return run(lambda session: bots.act(session, utcnow() + timedelta(days=1)))


@pytest.fixture
def seeded(client: TestClient) -> TestClient:
    assert run(bots.seed) == len(PERSONAS)
    bots.enable_adaptation()
    return client


def bot_id(client: TestClient, headers: dict, name: str) -> int:
    matches = client.get("/api/matches", headers=headers).json()
    return next(m["user_id"] for m in matches if m["full_name"].startswith(name))


def next_local(day: str, hour: int = 12) -> str:
    """The next `day` (e.g. "wed") at `hour` in the app's time zone, as an ISO string."""
    zone = ZoneInfo(settings.timezone)
    start = datetime.now(zone) + timedelta(days=1)
    while WEEK_ORDER[start.weekday()] != day:
        start += timedelta(days=1)
    return start.replace(hour=hour, minute=0, second=0, microsecond=0).isoformat()


def connect_with(client: TestClient, student: dict, name: str) -> str:
    """Sends a request to the virtual student, lets them accept it; returns the chat URL."""
    receiver = bot_id(client, student["headers"], name)
    client.post("/api/requests", headers=student["headers"], json={"receiver_id": receiver})
    act()
    [connection] = client.get("/api/connections", headers=student["headers"]).json()
    return f"/api/connections/{connection['id']}"


# --- Accounts -------------------------------------------------------------------------------


def test_exactly_five_distinct_students():
    assert len(PERSONAS) == 5
    assert len({p.key for p in PERSONAS}) == 5
    assert len({frozenset(p.courses) for p in PERSONAS}) == 5
    assert len({p.study_days for p in PERSONAS}) == 5
    assert len({p.major for p in PERSONAS}) >= 4
    assert {p.study_format for p in PERSONAS} == {"online", "in_person", "either"}
    assert all(p.about and p.style and p.study_times and p.university == "KBTU" for p in PERSONAS)
    # Nothing a student sees calls them a demo, a bot or a test account.
    visible = " ".join(
        [p.full_name + p.about + p.style for p in PERSONAS]
        + [g.name + g.description + "".join(t for _, t in g.chat) for g in GROUPS]
        + [p.title + p.body + "".join(t for _, t in p.comments) for p in POSTS]
    ).lower()
    assert not any(word in visible for word in ("demo", "test user", "virtual", "seed"))


def test_seeding_twice_creates_nothing_new(seeded, make_user):
    assert run(bots.seed) == 0
    assert run(bots.seed) == 0
    community = select(User).where(User.is_bot.is_(True), User.bot_owner_id.is_(None))
    assert len(run(lambda s: s.scalars(community)).all()) == len(PERSONAS)

    ann = make_user("ann@kbtu.kz", courses=["Databases"])
    posts = seeded.get("/api/forum/posts", headers=ann["headers"]).json()
    assert len(posts) == len(POSTS)
    groups = seeded.get("/api/groups", headers=ann["headers"]).json()
    assert [g["name"] for g in groups] == [g.name for g in GROUPS if g.course == "Databases"]
    for group in groups:
        assert 3 <= group["max_members"] <= 4


def test_virtual_students_cannot_sign_in(seeded):
    for persona in PERSONAS:
        response = seeded.post(
            "/api/auth/login", json={"email": persona.email, "password": "password123"}
        )
        assert response.status_code in (401, 422)
    some_bot = run(lambda s: s.scalar(select(User).where(User.is_bot.is_(True))))
    assert some_bot.email_verified_at is None
    forged = {"Authorization": f"Bearer {create_access_token(some_bot.id)}"}
    assert seeded.get("/api/auth/me", headers=forged).status_code == 401


def test_retired_students_are_removed_only_without_real_contacts(seeded, make_user):
    async def add_retired(session: AsyncSession, key: str) -> int:
        user = User(email=f"{key}@bots.studybuddy.demo", password_hash="!", is_bot=True)
        session.add(user)
        await session.commit()
        return user.id

    lonely = run(lambda s: add_retired(s, "lonely"))
    talked_to = run(lambda s: add_retired(s, "talkedto"))
    ann = make_user("ann@kbtu.kz")
    seeded.put("/api/profiles/me", headers=ann["headers"], json={**_profile(), "full_name": "Ann"})
    # A real student has a pending request from the retired account.
    run(lambda s: _request(s, talked_to, ann["id"]))

    run(bots.seed)
    remaining = run(lambda s: s.scalars(select(User.id).where(User.is_bot.is_(True))))
    ids = set(remaining.all())
    assert lonely not in ids
    assert talked_to in ids


def _profile() -> dict:
    from tests.conftest import profile_payload

    return profile_payload()


async def _request(session: AsyncSession, sender: int, receiver: int) -> None:
    from app.modules.study_requests.models import StudyRequest

    session.add(StudyRequest(sender_id=sender, receiver_id=receiver, status="pending"))
    await session.commit()


# --- Matching -------------------------------------------------------------------------------


# --- Requests and chat ----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("text", "start"),
    [
        ("Привет!", "Hey!"),
        ("спасибо большое", "Anytime"),
        ("Can you explain joins?", "Sure"),
        ("ok, bye", "See you"),
        ("Hi! Would you like to study together?", "Hey! Sure"),
        ("Let's practice SQL", "Hey! Sure"),
        ("I'm stuck on Physics homework", "Sure"),
    ],
)
def test_chat_reply_rules(text: str, start: str) -> None:
    assert chat_reply(PERSONAS[0], text, 0).startswith(start)


def test_reply_declines_a_course_the_student_does_not_take():
    aigerim = PERSONAS[0]
    reply = chat_reply(aigerim, "Want to prepare for Linear Algebra?", 0)
    assert reply.startswith("Sorry, I don't take Linear Algebra")
    assert "Databases" in reply


# --- Sessions -------------------------------------------------------------------------------


# --- Groups and forum -----------------------------------------------------------------------


def test_bot_owner_accepts_join_and_answers_group_chat(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Databases"])
    [group] = seeded.get("/api/groups", headers=ann["headers"]).json()
    seeded.post(f"/api/groups/{group['id']}/join", headers=ann["headers"], json={"message": ""})
    act()

    detail = seeded.get(f"/api/groups/{group['id']}", headers=ann["headers"]).json()
    assert detail["is_member"] is True
    assert detail["member_count"] == 3
    url = f"/api/groups/{group['id']}/messages"
    assert "Welcome" in seeded.get(url, headers=ann["headers"]).json()[-1]["body"]

    seeded.post(url, headers=ann["headers"], json={"body": "Thanks!"})
    act()
    assert seeded.get(url, headers=ann["headers"]).json()[-1]["body"].startswith("Anytime")


def test_full_bot_group_declines_a_join_request(seeded, make_user):
    # The Discrete maths group allows 3 members and has 2: one student fits, the next doesn't.
    ann = make_user("ann@kbtu.kz", courses=["Discrete Mathematics"])
    bob = make_user("bob@kbtu.kz", courses=["Discrete Mathematics"])
    [group] = seeded.get("/api/groups", headers=ann["headers"]).json()
    assert group["max_members"] == 3
    seeded.post(f"/api/groups/{group['id']}/join", headers=ann["headers"], json={"message": ""})
    act()
    seeded.post(f"/api/groups/{group['id']}/join", headers=bob["headers"], json={"message": ""})
    act()
    detail = seeded.get(f"/api/groups/{group['id']}", headers=bob["headers"]).json()
    assert detail["member_count"] == 3
    assert detail["is_member"] is False


def test_retired_groups_and_posts_go_unless_real_students_used_them(seeded, make_user):
    from app.modules.forum.models import ForumPost
    from app.modules.groups.models import GroupMember, StudyGroup

    ann = make_user("ann@kbtu.kz", courses=["Linear Algebra"])
    dana = run(lambda s: s.scalar(select(User).where(User.email.like("dana@%"))))
    from app.modules.profiles.models import Course

    course_id = run(lambda s: s.scalar(select(Course.id).limit(1)))

    async def add_old_content(session: AsyncSession) -> tuple[int, int, int]:
        lonely = StudyGroup(name="Old circle", course_id=course_id, owner_id=dana.id, max_members=4)
        joined = StudyGroup(
            name="Old but joined", course_id=course_id, owner_id=dana.id, max_members=4
        )
        post = ForumPost(author_id=dana.id, title="Old post", body="x", course_id=None)
        session.add_all([lonely, joined, post])
        await session.flush()
        session.add_all(
            [
                GroupMember(group_id=lonely.id, user_id=dana.id),
                GroupMember(group_id=joined.id, user_id=dana.id),
                GroupMember(group_id=joined.id, user_id=ann["id"]),
            ]
        )
        await session.commit()
        return lonely.id, joined.id, post.id

    lonely, joined, post = run(add_old_content)
    run(bots.seed)

    groups = set(run(lambda s: s.scalars(select(StudyGroup.id))).all())
    assert lonely not in groups
    assert joined in groups
    assert run(lambda s: s.get(ForumPost, post)) is None
    # The current starting content is untouched.
    assert len(run(lambda s: s.scalars(select(ForumPost.id))).all()) == len(POSTS)
