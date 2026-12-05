import asyncio
import smtplib
from email.message import EmailMessage
from typing import Iterable

from config import settings


def _send_sync(to_emails: list[str], subject: str, body: str):
    if not settings.SMTP_USER or not settings.SMTP_APP_PASSWORD or not to_emails:
        return

    msg = EmailMessage()
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_USER}>"
    msg["To"] = ", ".join(to_emails)
    msg["Subject"] = subject
    msg.set_content(body)

    try:
        if settings.SMTP_USE_SSL or settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                server.login(settings.SMTP_USER, settings.SMTP_APP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
                server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_APP_PASSWORD)
                server.send_message(msg)
    except Exception as exc:
        print(f"[SMTP] Failed to send email: {exc}")


async def send_notification_async(to_emails: Iterable[str], subject: str, body: str):
    recipients = [e.strip() for e in to_emails if e and "@" in e and not e.endswith(".kz.local")]
    if not recipients or not settings.SMTP_USER or not settings.SMTP_APP_PASSWORD:
        return
    await asyncio.to_thread(_send_sync, recipients, subject, body)

