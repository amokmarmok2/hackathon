from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from typing import List

from DB import get_db, User, EcoProblem, AuditLog
from security import get_current_user, require_role
from rate_limit import rate_limiter, client_ip
from audit import write_audit_log
import checking
import Hashing

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("/register", response_model=checking.UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(
    request: Request,
    user_in: checking.UserCreate,
    db: Session = Depends(get_db),
):
    ip = client_ip(request)
    rate_limiter.check_rate_limit(f"register:{ip}", max_requests=8, window_seconds=60)

    if db.query(User).filter(User.Email == user_in.Email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Этот Email уже зарегистрирован.")
    if db.query(User).filter(User.Phone == user_in.Phone).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Этот номер телефона уже зарегистрирован.")

    # Саморегистрация выдает ТОЛЬКО роль resident; повышение прав — через admin
    new_user = User(
        NS=user_in.NS,
        Phone=user_in.Phone,
        Email=user_in.Email,
        BIO=user_in.BIO,
        Password_hash=Hashing.get_password_hash(user_in.password),
        role="resident",
        device_id=user_in.device_id,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    if user_in.device_id:
        db.query(EcoProblem).filter(
            EcoProblem.device_id == user_in.device_id,
            EcoProblem.author_id.is_(None),
        ).update({"author_id": new_user.id})

    write_audit_log(
        db,
        user=new_user,
        action="user_registered",
        entity_type="account",
        entity_id=new_user.id,
        new_value="resident",
    )
    db.commit()
    return new_user


@router.get("/me", response_model=checking.UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=checking.UserResponse)
def update_me(
    user_update: checking.UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    update_data = user_update.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Не передано ни одного поля для обновления.")
    for key, value in update_data.items():
        setattr(current_user, key, value)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/all", response_model=List[checking.UserResponse])
def get_all_users(
    current_user: User = Depends(require_role(["admin", "coordinator"])),
    db: Session = Depends(get_db),
):
    return db.query(User).order_by(User.id.asc()).all()


@router.get("/audit-logs", response_model=List[checking.AuditLogResponse])
def get_audit_logs(
    limit: int = 100,
    current_user: User = Depends(require_role(["admin", "coordinator"])),
    db: Session = Depends(get_db),
):
    return db.query(AuditLog).order_by(AuditLog.id.desc()).limit(min(limit, 500)).all()


@router.patch("/{target_user_id}/role", response_model=checking.UserResponse)
def update_user_role(
    target_user_id: int,
    role_update: checking.UserRoleUpdate,
    admin_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db),
):
    target_user = db.query(User).filter(User.id == target_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    old_role = target_user.role
    target_user.role = role_update.role
    write_audit_log(
        db,
        user=admin_user,
        action="role_changed",
        entity_type="account",
        entity_id=target_user.id,
        old_value=old_role,
        new_value=role_update.role,
    )
    db.commit()
    db.refresh(target_user)
    return target_user


@router.get("/{user_id}", response_model=checking.PublicUserResponse)
def get_user_profile(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return target_user
