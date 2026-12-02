import asyncio
from collections.abc import Awaitable, Callable
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import SessionFactory
from app.core.time import utcnow
from app.modules.bots import service as bots
from app.modules.bots.personas import GROUPS, PERSONAS, POSTS
from app.modules.bots.replies import chat_reply
from tests.test_chat_sessions import session_payload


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
    return client


def bot_id(client: TestClient, headers: dict, name: str) -> int:
    matches = client.get("/api/matches", headers=headers).json()
    return next(m["user_id"] for m in matches if m["full_name"].startswith(name))


def test_seed_creates_demo_students_once(seeded, make_user):
    assert run(bots.seed) == 0
    ann = make_user("ann@kbtu.kz", courses=["Databases"])

    matches = seeded.get("/api/matches", headers=ann["headers"]).json()
    assert matches and all(m["is_bot"] for m in matches)
    posts = seeded.get("/api/forum/posts", headers=ann["headers"]).json()
    assert len(posts) == len(POSTS)
    groups = seeded.get("/api/groups", headers=ann["headers"]).json()
    assert [g["name"] for g in groups] == [g.name for g in GROUPS if g.course == "Databases"]


def test_bot_invites_new_student(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Machine Learning"])
    act()
    [request] = seeded.get("/api/requests", headers=ann["headers"]).json()
    assert request["sender"]["is_bot"] is True
    assert request["course"] == "Machine Learning"
    # Only one invitation per student.
    act()
    assert len(seeded.get("/api/requests", headers=ann["headers"]).json()) == 1


def test_bot_greets_after_student_accepts_invitation(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Machine Learning"])
    act()
    [request] = seeded.get("/api/requests", headers=ann["headers"]).json()
    seeded.post(f"/api/requests/{request['id']}/accept", headers=ann["headers"])
    act()
    [connection] = seeded.get("/api/connections", headers=ann["headers"]).json()
    assert "Machine Learning" in connection["last_message"]["body"]
    assert act() == 0


def test_bot_accepts_request_chats_and_accepts_session(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Physics I"])
    alikhan = bot_id(seeded, ann["headers"], "Alikhan")
    seeded.post("/api/requests", headers=ann["headers"], json={"receiver_id": alikhan})
    act()

    [connection] = seeded.get("/api/connections", headers=ann["headers"]).json()
    assert connection["partner"]["is_bot"] is True
    url = f"/api/connections/{connection['id']}"
    assert "Alikhan" in connection["last_message"]["body"]

    seeded.post(f"{url}/messages", headers=ann["headers"], json={"body": "When can we meet?"})
    act()
    messages = seeded.get(f"{url}/messages", headers=ann["headers"]).json()
    assert "free on" in messages[-1]["body"]
    assert act() == 0  # Nothing left to answer.

    proposal = seeded.post(f"{url}/sessions", headers=ann["headers"], json=session_payload())
    act()
    [item] = seeded.get("/api/sessions", headers=ann["headers"]).json()
    assert item["id"] == proposal.json()["id"]
    assert item["status"] == "accepted"


def test_bot_owner_accepts_join_and_answers_group_chat(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Databases"])
    [group] = seeded.get("/api/groups", headers=ann["headers"]).json()
    seeded.post(f"/api/groups/{group['id']}/join", headers=ann["headers"], json={"message": ""})
    act()

    detail = seeded.get(f"/api/groups/{group['id']}", headers=ann["headers"]).json()
    assert detail["is_member"] is True
    url = f"/api/groups/{group['id']}/messages"
    assert "Welcome" in seeded.get(url, headers=ann["headers"]).json()[-1]["body"]

    seeded.post(url, headers=ann["headers"], json={"body": "Thanks!"})
    act()
    assert seeded.get(url, headers=ann["headers"]).json()[-1]["body"].startswith("Anytime")


def test_bot_comments_forum_post(seeded, make_user):
    ann = make_user("ann@kbtu.kz", courses=["Linear Algebra"])
    post = seeded.post(
        "/api/forum/posts",
        headers=ann["headers"],
        json={"title": "Eigenvalues help", "body": "Anyone?", "course": "Linear Algebra"},
    ).json()
    act()
    detail = seeded.get(f"/api/forum/posts/{post['id']}", headers=ann["headers"]).json()
    [comment] = detail["comments"]
    assert comment["author"]["is_bot"] is True
    assert "Linear Algebra" in comment["body"]


@pytest.mark.parametrize(
    ("text", "start"),
    [
        ("Привет!", "Hey!"),
        ("спасибо большое", "Anytime"),
        ("Can you explain joins?", "Sure"),
        ("ok, bye", "See you"),
    ],
)
def test_chat_reply_rules(text: str, start: str) -> None:
    assert chat_reply(PERSONAS[0], text, 0).startswith(start)
