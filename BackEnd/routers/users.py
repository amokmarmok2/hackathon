from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from DB import get_db, User, EcoProblem
from security import get_current_user, require_role
import checking
import Hashing

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.post("/register", response_model=checking.UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_in: checking.UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.Email == user_in.Email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Этот Email уже зарегистрирован.")
    if db.query(User).filter(User.Phone == user_in.Phone).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Этот номер телефона уже зарегистрирован.")

    new_user = User(
        NS=user_in.NS,
        Phone=user_in.Phone,
        Email=user_in.Email,
        BIO=user_in.BIO,
        Password_hash=Hashing.get_password_hash(user_in.password),
        role=user_in.role or "executor",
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
    current_user: User = Depends(require_role(["b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    return db.query(User).all()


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


@router.patch("/{target_user_id}/role", response_model=checking.UserResponse)
def update_user_role(
    target_user_id: int,
    role_update: checking.UserRoleUpdate,
    admin_user: User = Depends(require_role(["b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    target_user = db.query(User).filter(User.id == target_user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    target_user.role = role_update.role
    db.commit()
    db.refresh(target_user)
    return target_user
