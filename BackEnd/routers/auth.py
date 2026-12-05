from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from DB import get_db, User
from Hashing import verify_password
from security import create_access_token, set_auth_cookie, clear_auth_cookie
from rate_limit import rate_limiter, client_ip
from audit import write_audit_log
from config import settings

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


@router.post("/logout")
def logout(response: Response):
    clear_auth_cookie(response)
    return {"status": "logged_out"}
