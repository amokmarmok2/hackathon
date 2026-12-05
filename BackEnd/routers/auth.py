from datetime import timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from DB import get_db, User, EcoProblem
from Hashing import verify_password, get_password_hash
from security import create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES
import checking

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login")
def login_for_access_token(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.Email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.Password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный Email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        data={"sub": user.Email},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/quick-phone")
def quick_phone_auth(payload: checking.QuickPhoneAuth, db: Session = Depends(get_db)):
    """Вход / регистрация в 1 клик по номеру телефона (+7...) и привязка device_id."""
    user = db.query(User).filter(User.Phone == payload.Phone).first()
    created = False

    if not user:
        digits = payload.Phone.replace("+", "")
        auto_email = f"u{digits}@eco-almaty.kz"
        # На случай коллизии
        if db.query(User).filter(User.Email == auto_email).first():
            auto_email = f"u{digits}_{secrets.token_hex(2)}@eco-almaty.kz"

        user = User(
            NS=(payload.NS or f"Участник {payload.Phone[-4:]}").strip(),
            Phone=payload.Phone,
            Email=auto_email,
            Password_hash=get_password_hash(secrets.token_urlsafe(16)),
            role=payload.role or "guest",
            device_id=payload.device_id,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        created = True
    elif payload.device_id and not user.device_id:
        user.device_id = payload.device_id
        db.commit()

    # Привязываем все анонимные точки этого device_id к аккаунту
    if payload.device_id:
        db.query(EcoProblem).filter(
            EcoProblem.device_id == payload.device_id,
            EcoProblem.author_id.is_(None),
        ).update({"author_id": user.id})
        db.commit()

    access_token = create_access_token(
        data={"sub": user.Email},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "created": created,
        "role": user.role,
    }
