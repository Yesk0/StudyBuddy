from functools import cached_property
from typing import Literal
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_SECRET_KEY = "dev-only-secret-key-change-me-in-production"
MIN_SECRET_KEY_LENGTH = 32


class Settings(BaseSettings):
    # hide_input_in_errors: a failed startup check must not print secrets into the log.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", hide_input_in_errors=True)

    # "production" turns unsafe defaults into startup errors (see `check_production`).
    app_env: Literal["development", "production"] = "development"
    database_url: str = "postgresql+asyncpg://studybuddy:studybuddy@localhost:5433/studybuddy"
    # NullPool opens a connection per session: needed behind PgBouncer-style poolers
    # (such as Neon's "-pooler" host) and in tests that use several event loops.
    database_null_pool: bool = False
    secret_key: str = DEFAULT_SECRET_KEY
    access_token_expire_minutes: int = 60 * 24 * 7
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    # Comma-separated list of exact email domains allowed to sign up. StudyBuddy is for KBTU
    # students, so only @kbtu.kz by default; empty means any domain (local experiments only).
    allowed_email_domains: str = "kbtu.kz"
    api_prefix: str = "/api"
    # Public address of the frontend, used for links in emails.
    app_url: str = "http://localhost:5173"
    # Time zone used to show session times in emails.
    timezone: str = "Asia/Almaty"

    # "auto" sends through SMTP when SMTP_HOST is set and prints emails to the log otherwise.
    # "resend" uses the Resend HTTP API (https://resend.com); it works on hosts that block
    # SMTP ports, such as Render's free plan.
    email_backend: Literal["auto", "smtp", "resend", "console", "memory"] = "auto"
    resend_api_key: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_starttls: bool = False
    smtp_from: str = "StudyBuddy <no-reply@studybuddy.local>"

    email_verification_required: bool = True
    reminders_enabled: bool = True
    reminder_check_seconds: int = 60

    # Limits sign-in and sign-up attempts per client (see app/core/rate_limit.py).
    rate_limit_enabled: bool = True

    # Demo students that answer requests, chats and forum posts (see app/modules/bots).
    bots_enabled: bool = True
    bot_tick_seconds: float = 3

    @field_validator("database_url")
    @classmethod
    def use_async_driver(cls, url: str) -> str:
        return to_asyncpg_url(url)

    @property
    def resolved_email_backend(self) -> str:
        if self.email_backend == "auto":
            return "smtp" if self.smtp_host else "console"
        return self.email_backend

    @model_validator(mode="after")
    def check_production(self) -> "Settings":
        """Refuses to start a production server with settings that break it or make it unsafe."""
        if self.app_env != "production":
            return self
        if self.secret_key == DEFAULT_SECRET_KEY or len(self.secret_key) < MIN_SECRET_KEY_LENGTH:
            raise ValueError(
                f"SECRET_KEY must be a random string of at least {MIN_SECRET_KEY_LENGTH} characters"
            )
        if self.email_verification_required:
            if self.resolved_email_backend in ("console", "memory"):
                raise ValueError(
                    "Students could never receive their verification code: set "
                    "EMAIL_BACKEND=resend with RESEND_API_KEY, or configure SMTP, "
                    "or set EMAIL_VERIFICATION_REQUIRED=false"
                )
            if self.resolved_email_backend == "resend" and not self.resend_api_key:
                raise ValueError("EMAIL_BACKEND=resend needs RESEND_API_KEY")
        return self

    @cached_property
    def cors_origin_list(self) -> list[str]:
        return _split(self.cors_origins)

    @cached_property
    def allowed_email_domain_list(self) -> list[str]:
        return [domain.lower() for domain in _split(self.allowed_email_domains)]


def to_asyncpg_url(url: str) -> str:
    """Adapts plain PostgreSQL URLs (as given by Neon or Render) to the asyncpg driver.

    asyncpg takes `ssl` instead of libpq's `sslmode` and rejects `channel_binding`.
    """
    parts = urlsplit(url)
    if parts.scheme not in ("postgres", "postgresql"):
        return url
    query = []
    for key, value in parse_qsl(parts.query):
        if key == "sslmode":
            query.append(("ssl", value))
        elif key != "channel_binding":
            query.append((key, value))
    return urlunsplit(parts._replace(scheme="postgresql+asyncpg", query=urlencode(query)))


def _split(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


settings = Settings()
