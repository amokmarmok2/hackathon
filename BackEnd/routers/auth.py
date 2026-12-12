from datetime import timedelta
import secrets
import time
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from DB import get_db, User, EcoProblem
from Hashing import verify_password, get_password_hash
from security import create_access_token, set_auth_cookie, clear_auth_cookie
from rate_limit import rate_limiter, client_ip
from audit import write_audit_log
from mailer import send_notification_async
from config import settings
import checking

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# Временное хранилище одноразовых 6-значных кодов: email -> (code, expires_at, attempts)
_email_otp_store: dict[str, tuple[str, float, int]] = {}


@router.post("/login")
def login_for_access_token(
    request: Request,
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    ip = client_ip(request)
    rate_limiter.check_rate_limit(f"login:{ip}", max_requests=15, window_seconds=60)
    rate_limiter.check_login_lockout(f"acc:{form_data.username.lower()}")

    user = db.query(User).filter(User.Email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.Password_hash):
        rate_limiter.record_failed_login(f"acc:{form_data.username.lower()}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный Email или пароль",
        )

    rate_limiter.reset_failed_login(f"acc:{form_data.username.lower()}")
    token = create_access_token(
        data={"sub": user.Email},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    set_auth_cookie(response, token)
    write_audit_log(db, user=user, action="user_login", entity_type="account", entity_id=user.id)
    db.commit()
    return {"status": "ok", "role": user.role}


@router.post("/quick-email/request")
def request_quick_email_code(
    request: Request,
    payload: checking.QuickEmailRequest,
    background_tasks: BackgroundTasks,
):
    """Отправляет 6-значный код подтверждения на Email для быстрого входа/регистрации."""
    ip = client_ip(request)
    email = payload.Email.lower().strip()
    rate_limiter.check_rate_limit(f"otp_req:{ip}", max_requests=6, window_seconds=60)
    rate_limiter.check_rate_limit(f"otp_email:{email}", max_requests=3, window_seconds=60)

    code = f"{secrets.randbelow(1000000):06d}"
    _email_otp_store[email] = (code, time.monotonic() + 600, 0)

    smtp_configured = bool(settings.RESEND_API_KEY or (settings.SMTP_USER and settings.SMTP_APP_PASSWORD))
    if smtp_configured:
        background_tasks.add_task(
            send_notification_async,
            [email],
            "Код входа EcoVolunteers",
            f"Ваш одноразовый код для входа/регистрации: {code}\nКод действителен 10 минут.",
        )
        return {"status": "sent", "dev_mode": False}

    # Локальный dev-режим без настроенного SMTP
    return {"status": "sent", "dev_mode": True, "dev_code": code}


@router.post("/quick-email/verify")
def verify_quick_email_code(
    request: Request,
    response: Response,
    payload: checking.QuickEmailVerify,
    db: Session = Depends(get_db),
):
    """Проверяет 6-значный код, при необходимости регистрирует resident и выдает httpOnly cookie."""
    ip = client_ip(request)
    rate_limiter.check_rate_limit(f"otp_ver:{ip}", max_requests=15, window_seconds=60)

    email = payload.Email.lower().strip()
    entry = _email_otp_store.get(email)
    if not entry:
        raise HTTPException(status_code=400, detail="Сначала запросите код на почту")

    saved_code, expires_at, attempts = entry
    if time.monotonic() > expires_at:
        _email_otp_store.pop(email, None)
        raise HTTPException(status_code=400, detail="Срок действия кода истек. Запросите новый.")

    if attempts >= 5:
        _email_otp_store.pop(email, None)
        raise HTTPException(status_code=429, detail="Превышено число попыток ввода кода.")

    if not secrets.compare_digest(saved_code, payload.code.strip()):
        _email_otp_store[email] = (saved_code, expires_at, attempts + 1)
        raise HTTPException(status_code=401, detail="Неверный код подтверждения")

    _email_otp_store.pop(email, None)

    user = db.query(User).filter(User.Email == email).first()
    created = False
    if not user:
        # Генерируем уникальный технический номер формата +7000XXXXXXX, т.к. Phone уникален в БД
        placeholder_phone = f"+7000{secrets.randbelow(10000000):07d}"
        while db.query(User).filter(User.Phone == placeholder_phone).first():
            placeholder_phone = f"+7000{secrets.randbelow(10000000):07d}"

        default_name = (payload.NS or email.split("@")[0]).strip()[:80]
        user = User(
            NS=default_name or "Житель",
            Phone=placeholder_phone,
            Email=email,
            Password_hash=get_password_hash(secrets.token_urlsafe(16)),
            role="resident",
            device_id=payload.device_id,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        created = True
    elif payload.device_id and not user.device_id:
        user.device_id = payload.device_id
        db.commit()

    if payload.device_id:
        db.query(EcoProblem).filter(
            EcoProblem.device_id == payload.device_id,
            EcoProblem.author_id.is_(None),
        ).update({"author_id": user.id})
        db.commit()

    token = create_access_token(
        data={"sub": user.Email},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    set_auth_cookie(response, token)
    write_audit_log(
        db,
        user=user,
        action="quick_email_register" if created else "quick_email_login",
        entity_type="account",
        entity_id=user.id,
        new_value=user.role,
    )
    db.commit()
    return {"status": "ok", "created": created, "role": user.role}


@router.post("/logout")
def logout(response: Response):
    clear_auth_cookie(response)
    return {"status": "logged_out"}
