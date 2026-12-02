import asyncio
import json
import logging
import smtplib
import urllib.error
import urllib.request
from dataclasses import dataclass
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"
SEND_TIMEOUT_SECONDS = 15


@dataclass(frozen=True)
class OutgoingEmail:
    to: str
    subject: str
    body: str


class EmailError(Exception):
    pass


class Mailer:
    """Sends plain-text emails through SMTP, the Resend API, the log, or a memory outbox."""

    def __init__(self) -> None:
        self.outbox: list[OutgoingEmail] = []

    @property
    def backend(self) -> str:
        return settings.resolved_email_backend

    async def send(self, to: str, subject: str, body: str) -> None:
        email = OutgoingEmail(to=to, subject=subject, body=body)
        match self.backend:
            case "memory":
                self.outbox.append(email)
            case "console":
                logger.warning("Email to %s | %s\n%s", to, subject, body)
            case "resend":
                try:
                    await asyncio.to_thread(_send_resend, email)
                except (OSError, ValueError) as error:
                    logger.exception("Could not send email to %s through Resend", to)
                    raise EmailError("Could not send the email. Try again later.") from error
            case _:
                try:
                    await asyncio.to_thread(_send_smtp, email)
                except (OSError, smtplib.SMTPException) as error:
                    logger.exception("Could not send email to %s", to)
                    raise EmailError("Could not send the email. Try again later.") from error


def _send_resend(email: OutgoingEmail) -> None:
    payload = {
        "from": settings.smtp_from,
        "to": [email.to],
        "subject": email.subject,
        "text": email.body,
    }
    request = urllib.request.Request(
        RESEND_URL,
        data=json.dumps(payload).encode(),
        method="POST",
        headers={
            "Authorization": f"Bearer {settings.resend_api_key}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=SEND_TIMEOUT_SECONDS) as response:
            response.read()
    except urllib.error.HTTPError as error:
        # The body explains what is wrong (unverified sender domain, bad key, ...).
        detail = error.read().decode(errors="replace")[:300]
        raise ValueError(f"Resend answered {error.code}: {detail}") from error


def _send_smtp(email: OutgoingEmail) -> None:
    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = email.to
    message["Subject"] = email.subject
    message.set_content(email.body)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as client:
        if settings.smtp_starttls:
            client.starttls()
        if settings.smtp_username:
            client.login(settings.smtp_username, settings.smtp_password)
        client.send_message(message)


mailer = Mailer()
