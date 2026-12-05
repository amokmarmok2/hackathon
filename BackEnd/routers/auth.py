from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta

from DB import get_db, User
from Hashing import verify_password
from security import create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/login")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    print(f"ПОПЫТКА ЛОГИНА")
    print(f"Введенный Email '{form_data.username}'")
    print(f"Введенный Пароль: '{form_data.password}'")
    
    user = db.query(User).filter(User.Email == form_data.username).first()
    print(f"Найден ли юзер в базе: {user is not None}")
    
    if user:
        is_password_correct = verify_password(form_data.password, user.Password_hash)
        print(f"Совпал ли пароль: {is_password_correct}")
    
    if not user or not verify_password(form_data.password, user.Password_hash):
        print("ИТОГ: Отдаем 401 ошибку")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный Email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    print("ИТОГ: Успех! Выдаем токен")
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.Email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}