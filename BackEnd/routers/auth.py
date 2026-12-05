from datetime import timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from DB import get_db, User, EcoProblem
from Hashing import verify_password, get_password_hash
from security import create_access_token, set_auth_cookie, clear_auth_cookie
from rate_limit import rate_limiter, client_ip
from audit import write_audit_log
from config import settings
import checking

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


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


@router.post("/quick-phone")
def quick_phone_auth(
    request: Request,
    response: Response,
    payload: checking.QuickPhoneAuth,
    db: Session = Depends(get_db),
):
    """Быстрый вход/регистрация по телефону (+7...) с выдачей httpOnly cookie. Роль всегда resident."""
    ip = client_ip(request)
    rate_limiter.check_rate_limit(f"quick_phone:{ip}", max_requests=10, window_seconds=60)

    user = db.query(User).filter(User.Phone == payload.Phone).first()
    created = False

    if not user:
        digits = payload.Phone.replace("+", "")
        auto_email = f"u{digits}@eco-almaty.kz"
        if db.query(User).filter(User.Email == auto_email).first():
            auto_email = f"u{digits}_{secrets.token_hex(2)}@eco-almaty.kz"

        user = User(
            NS=(payload.NS or f"Житель {payload.Phone[-4:]}").strip(),
            Phone=payload.Phone,
            Email=auto_email,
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
        action="quick_phone_register" if created else "quick_phone_login",
        entity_type="account",
        entity_id=user.id,
    )
    db.commit()
    return {"status": "ok", "created": created, "role": user.role}


@router.post("/logout")
def logout(response: Response):
    clear_auth_cookie(response)
    return {"status": "logged_out"}
