"""Everything a student can do while they are the only one registered (bots are off in tests)."""

from app.core.email import mailer
from tests.test_chat_sessions import connect, session_payload


def test_lonely_student_sees_empty_lists(client, make_user):
    ann = make_user("ann@kbtu.kz")
    headers = ann["headers"]

    assert client.get("/api/matches", headers=headers).json() == []
    assert client.get("/api/requests?box=incoming", headers=headers).json() == []
    assert client.get("/api/requests?box=outgoing", headers=headers).json() == []
    assert client.get("/api/connections", headers=headers).json() == []
    assert client.get("/api/groups", headers=headers).json() == []
    assert client.get("/api/groups?scope=mine", headers=headers).json() == []
    assert client.get("/api/forum/posts", headers=headers).json() == []
    assert client.get("/api/sessions", headers=headers).json() == []

    response = client.post("/api/requests", headers=headers, json={"receiver_id": ann["id"]})
    assert response.status_code == 400
    missing = client.post("/api/requests", headers=headers, json={"receiver_id": 999})
    assert missing.status_code == 404


def test_personal_session_lifecycle(client, make_user):
    ann = make_user("ann@kbtu.kz")
    headers = ann["headers"]

    created = client.post("/api/sessions", headers=headers, json=session_payload())
    assert created.status_code == 201, created.text
    personal = created.json()
    assert personal["status"] == "accepted"
    assert personal["connection_id"] is None and personal["group_id"] is None

    [item] = client.get("/api/sessions", headers=headers).json()
    assert item["partner"] is None and item["group"] is None

    changed = client.put(
        f"/api/sessions/{personal['id']}",
        headers=headers,
        json={**session_payload(hours_from_now=48), "title": "Revise SQL joins"},
    )
    assert changed.status_code == 200
    assert changed.json()["title"] == "Revise SQL joins"
    assert changed.json()["status"] == "accepted"

    past = client.put(f"/api/sessions/{personal['id']}", headers=headers, json=session_payload(-1))
    assert past.status_code == 422

    answer = client.post(f"/api/sessions/{personal['id']}/accept", headers=headers)
    assert answer.status_code == 409

    # Nobody else can see, change or delete it.
    bob = make_user("bob@kbtu.kz")
    assert client.get("/api/sessions", headers=bob["headers"]).json() == []
    stranger = client.delete(f"/api/sessions/{personal['id']}", headers=bob["headers"])
    assert stranger.status_code == 404

    assert client.delete(f"/api/sessions/{personal['id']}", headers=headers).status_code == 204
    assert client.get("/api/sessions", headers=headers).json() == []


def test_personal_session_reminder(client, make_user):
    from app.core.database import SessionFactory
    from app.modules.study_sessions.reminders import send_due_reminders

    ann = make_user("ann@kbtu.kz")
    client.post("/api/sessions", headers=ann["headers"], json=session_payload(hours_from_now=2))
    mailer.outbox.clear()

    import asyncio

    async def remind() -> int:
        async with SessionFactory() as session:
            return await send_due_reminders(session)

    assert asyncio.run(remind()) == 1
    [message] = mailer.outbox
    assert message.to == "ann@kbtu.kz"
    assert "personal study session" in message.body


def test_shared_session_edit_needs_new_answer_and_cannot_be_deleted(client, make_user):
    ann, bob, connection_id = connect(client, make_user)
    proposal = client.post(
        f"/api/connections/{connection_id}/sessions",
        headers=ann["headers"],
        json=session_payload(),
    ).json()
    client.post(f"/api/sessions/{proposal['id']}/accept", headers=bob["headers"])

    not_mine = client.put(
        f"/api/sessions/{proposal['id']}", headers=bob["headers"], json=session_payload(30)
    )
    assert not_mine.status_code == 403

    moved = client.put(
        f"/api/sessions/{proposal['id']}", headers=ann["headers"], json=session_payload(30)
    )
    assert moved.json()["status"] == "proposed"

    deleted = client.delete(f"/api/sessions/{proposal['id']}", headers=ann["headers"])
    assert deleted.status_code == 409


def test_group_with_one_member(client, make_user):
    ann = make_user("ann@kbtu.kz")
    group = client.post(
        "/api/groups",
        headers=ann["headers"],
        json={"name": "Databases finals", "course": "Databases", "max_members": 3},
    )
    assert group.status_code == 201
    detail = group.json()
    assert detail["member_count"] == 1 and detail["is_owner"]

    session = client.post(
        f"/api/groups/{detail['id']}/sessions", headers=ann["headers"], json=session_payload()
    )
    assert session.status_code == 201
    message = client.post(
        f"/api/groups/{detail['id']}/messages", headers=ann["headers"], json={"body": "Plan"}
    )
    assert message.status_code == 201


def test_forum_post_edit_and_own_comments(client, make_user):
    ann = make_user("ann@kbtu.kz")
    headers = ann["headers"]
    post = client.post(
        "/api/forum/posts",
        headers=headers,
        json={"title": "Midterm plan", "body": "Who is in?", "course": "Databases"},
    ).json()

    edited = client.put(
        f"/api/forum/posts/{post['id']}",
        headers=headers,
        json={"title": "Midterm plan v2", "body": "Updated", "course": None},
    )
    assert edited.status_code == 200
    assert edited.json()["title"] == "Midterm plan v2"
    assert edited.json()["course"] is None

    comment = client.post(
        f"/api/forum/posts/{post['id']}/comments", headers=headers, json={"body": "Note to self"}
    )
    assert comment.status_code == 201
    assert comment.json()["comment_count"] == 1

    bob = make_user("bob@kbtu.kz")
    forbidden = client.put(
        f"/api/forum/posts/{post['id']}",
        headers=bob["headers"],
        json={"title": "Hijacked", "body": "x"},
    )
    assert forbidden.status_code == 403
    assert client.delete(f"/api/forum/posts/{post['id']}", headers=headers).status_code == 204
