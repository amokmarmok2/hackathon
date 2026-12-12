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


async def _send_via_resend(to_emails: list[str], subject: str, body: str) -> bool:
    if not settings.RESEND_API_KEY:
        return False
    try:
        import httpx
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                json={
                    "from": settings.RESEND_FROM_EMAIL,
                    "to": to_emails,
                    "subject": subject,
                    "text": body,
                },
            )
            if resp.status_code >= 400:
                print(f"[RESEND] Failed ({resp.status_code}): {resp.text}")
                return False
            return True
    except Exception as exc:
        print(f"[RESEND] Failed to send email: {exc}")
        return False


async def send_notification_async(to_emails: Iterable[str], subject: str, body: str):
    recipients = [e.strip() for e in to_emails if e and "@" in e and not e.endswith(".kz.local")]
    if not recipients:
        return
    if settings.RESEND_API_KEY:
        await _send_via_resend(recipients, subject, body)
        return
    if not settings.SMTP_USER or not settings.SMTP_APP_PASSWORD:
        return
    await asyncio.to_thread(_send_sync, recipients, subject, body)

