"""Production safeguards: rate limits, startup checks, the Resend mailer and the health check."""

import asyncio
import json

import pytest
from pydantic import ValidationError

from app.core import email as email_module
from app.core.config import DEFAULT_SECRET_KEY, Settings
from app.core.email import EmailError, Mailer
from app.core.rate_limit import RateLimiter
from app.modules.auth.router import LOGIN_PER_ACCOUNT, REGISTER_PER_CLIENT

GOOD_KEY = "k" * 40


def test_login_attempts_are_limited_per_account(client, make_user):
    make_user("ann@kbtu.kz")
    limit, _ = LOGIN_PER_ACCOUNT
    wrong = {"email": "ann@kbtu.kz", "password": "wrong-password"}
    for _ in range(limit):
        assert client.post("/api/auth/login", json=wrong).status_code == 401

    blocked = client.post("/api/auth/login", json={**wrong, "email": "ANN@kbtu.kz"})
    assert blocked.status_code == 429
    assert "Try again in" in blocked.json()["detail"]
    # Even the right password waits: otherwise the limit would only slow down guessing.
    right = {"email": "ann@kbtu.kz", "password": "password123"}
    assert client.post("/api/auth/login", json=right).status_code == 429
    # Other accounts are not affected.
    make_user("bob@kbtu.kz")
    bob = {"email": "bob@kbtu.kz", "password": "password123"}
    assert client.post("/api/auth/login", json=bob).status_code == 200


def test_sign_ups_are_limited_per_client(client):
    limit, _ = REGISTER_PER_CLIENT
    for number in range(limit):
        response = client.post(
            "/api/auth/register",
            json={"email": f"student{number}@kbtu.kz", "password": "password123"},
        )
        assert response.status_code == 201, response.text
    response = client.post(
        "/api/auth/register", json={"email": "one.more@kbtu.kz", "password": "password123"}
    )
    assert response.status_code == 429


def test_rate_limiter_window_slides(monkeypatch):
    now = [1000.0]
    monkeypatch.setattr("app.core.rate_limit.time.monotonic", lambda: now[0])
    limiter = RateLimiter()
    limiter.check("key", 2, 60)
    limiter.check("key", 2, 60)
    with pytest.raises(Exception, match="Try again in 60 seconds"):
        limiter.check("key", 2, 60)
    now[0] += 61
    limiter.check("key", 2, 60)


@pytest.mark.parametrize(
    ("overrides", "message"),
    [
        ({"secret_key": DEFAULT_SECRET_KEY}, "SECRET_KEY"),
        ({"secret_key": "short"}, "SECRET_KEY"),
        ({"email_backend": "console"}, "verification code"),
        ({"email_backend": "auto", "smtp_host": ""}, "verification code"),
        ({"email_backend": "resend", "resend_api_key": ""}, "RESEND_API_KEY"),
    ],
)
def test_production_refuses_unsafe_settings(overrides, message):
    values = {
        "app_env": "production",
        "secret_key": GOOD_KEY,
        "email_backend": "smtp",
        "smtp_host": "smtp.example.com",
    }
    with pytest.raises(ValidationError, match=message):
        Settings(**{**values, **overrides})


@pytest.mark.parametrize(
    "overrides",
    [
        {"email_backend": "resend", "resend_api_key": "re_123"},
        {"email_backend": "smtp", "smtp_host": "smtp.example.com"},
        # Without verification nobody waits for a code, so the log is acceptable.
        {"email_backend": "console", "email_verification_required": False},
    ],
)
def test_production_accepts_working_settings(overrides):
    settings = Settings(app_env="production", secret_key=GOOD_KEY, **overrides)
    assert settings.app_env == "production"


def test_development_keeps_convenient_defaults():
    settings = Settings(
        app_env="development", secret_key=DEFAULT_SECRET_KEY, email_backend="console"
    )
    assert settings.resolved_email_backend == "console"


class _FakeResponse:
    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def read(self) -> bytes:
        return b'{"id": "1"}'


def test_resend_backend_posts_the_email(monkeypatch):
    sent = []

    def fake_urlopen(request, timeout):
        sent.append((request, timeout))
        return _FakeResponse()

    monkeypatch.setattr(email_module.settings, "email_backend", "resend")
    monkeypatch.setattr(email_module.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(email_module.urllib.request, "urlopen", fake_urlopen)

    asyncio.run(Mailer().send("ann@kbtu.kz", "123456 is your code", "Hello"))

    [(request, timeout)] = sent
    assert request.full_url == email_module.RESEND_URL
    assert request.get_header("Authorization") == "Bearer re_test"
    body = json.loads(request.data)
    assert body["to"] == ["ann@kbtu.kz"]
    assert body["subject"] == "123456 is your code"
    assert body["text"] == "Hello"
    assert timeout == email_module.SEND_TIMEOUT_SECONDS


def test_resend_errors_become_email_errors(monkeypatch):
    def failing_urlopen(request, timeout):
        raise email_module.urllib.error.URLError("no network")

    monkeypatch.setattr(email_module.settings, "email_backend", "resend")
    monkeypatch.setattr(email_module.urllib.request, "urlopen", failing_urlopen)
    with pytest.raises(EmailError):
        asyncio.run(Mailer().send("ann@kbtu.kz", "subject", "body"))


def test_health_checks_the_database(client, monkeypatch):
    assert client.get("/api/health").json() == {"status": "ok", "database": "ok"}

    class BrokenSession:
        async def __aenter__(self):
            raise OSError("connection refused")

        async def __aexit__(self, *_):
            return False

    monkeypatch.setattr("app.main.SessionFactory", BrokenSession)
    response = client.get("/api/health")
    assert response.status_code == 503
    assert response.json()["database"] == "unreachable"
