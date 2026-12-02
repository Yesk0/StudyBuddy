"""Simultaneous requests, replayed from the audit, against PostgreSQL row locks.

Run with TEST_DATABASE_URL pointing to an empty PostgreSQL database; skipped on SQLite,
which serializes every write and so can't show these races.
"""

import asyncio
from collections import Counter

import httpx

from app.main import app
from tests.conftest import requires_postgres

pytestmark = requires_postgres


def _at_once(*calls: tuple[str, str, dict, dict | None]) -> list[int]:
    """Sends all requests concurrently through the ASGI app and returns their status codes."""

    async def run() -> list[int]:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as http:
            responses = await asyncio.gather(
                *(
                    http.request(method, url, headers=headers, json=body)
                    for method, url, headers, body in calls
                )
            )
        return [response.status_code for response in responses]

    return asyncio.run(run())


def test_identical_requests_at_once_create_one(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    statuses = _at_once(
        *[("POST", "/api/requests", ann["headers"], {"receiver_id": bob["id"]})] * 8
    )
    assert Counter(statuses) == {201: 1, 409: 7}
    assert len(client.get("/api/requests", headers=bob["headers"]).json()) == 1


def test_crossing_requests_at_once_create_one(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    statuses = _at_once(
        ("POST", "/api/requests", ann["headers"], {"receiver_id": bob["id"]}),
        ("POST", "/api/requests", bob["headers"], {"receiver_id": ann["id"]}),
    )
    assert sorted(statuses) == [201, 409]
    incoming = [
        *client.get("/api/requests", headers=ann["headers"]).json(),
        *client.get("/api/requests", headers=bob["headers"]).json(),
    ]
    assert [r["status"] for r in incoming] == ["pending"]


def test_accept_and_cancel_at_once_have_one_winner(client, make_user):
    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    request = client.post(
        "/api/requests", headers=ann["headers"], json={"receiver_id": bob["id"]}
    ).json()
    statuses = _at_once(
        ("POST", f"/api/requests/{request['id']}/accept", bob["headers"], None),
        ("POST", f"/api/requests/{request['id']}/cancel", ann["headers"], None),
    )
    assert sorted(statuses) == [200, 409]

    [final] = client.get("/api/requests", headers=bob["headers"]).json()
    chats = client.get("/api/connections", headers=bob["headers"]).json()
    # Either the chat exists and the request says accepted, or neither.
    assert (final["status"] == "accepted") == (len(chats) == 1)


def test_group_never_grows_past_its_size(client, make_user):
    owner = make_user("owner@kbtu.kz")
    group = client.post(
        "/api/groups",
        headers=owner["headers"],
        json={"name": "Midterm squad", "course": "Databases", "max_members": 3},
    ).json()
    for name in ("ann", "bob", "cat", "dan"):
        student = make_user(f"{name}@kbtu.kz")
        response = client.post(
            f"/api/groups/{group['id']}/join", headers=student["headers"], json={"message": ""}
        )
        assert response.status_code == 200, response.text
    pending = client.get(f"/api/groups/{group['id']}", headers=owner["headers"]).json()[
        "pending_requests"
    ]

    statuses = _at_once(
        *[
            ("POST", f"/api/group-requests/{r['id']}/accept", owner["headers"], None)
            for r in pending
        ]
    )
    assert Counter(statuses) == {200: 2, 409: 2}
    detail = client.get(f"/api/groups/{group['id']}", headers=owner["headers"]).json()
    assert detail["member_count"] == 3


def test_session_answer_and_cancel_at_once_have_one_winner(client, make_user):
    from datetime import UTC, datetime, timedelta

    ann, bob = make_user("ann@kbtu.kz"), make_user("bob@kbtu.kz")
    request = client.post(
        "/api/requests", headers=ann["headers"], json={"receiver_id": bob["id"]}
    ).json()
    connection_id = client.post(
        f"/api/requests/{request['id']}/accept", headers=bob["headers"]
    ).json()["connection_id"]
    proposal = client.post(
        f"/api/connections/{connection_id}/sessions",
        headers=ann["headers"],
        json={
            "title": "Normalization",
            "starts_at": (datetime.now(UTC) + timedelta(days=2)).isoformat(),
            "duration_minutes": 60,
            "format": "online",
        },
    ).json()

    statuses = _at_once(
        ("POST", f"/api/sessions/{proposal['id']}/accept", bob["headers"], None),
        ("POST", f"/api/sessions/{proposal['id']}/decline", bob["headers"], None),
    )
    assert sorted(statuses) == [200, 409]
