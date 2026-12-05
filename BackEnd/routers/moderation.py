from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from DB import get_db, ModerationRequest, User
from security import get_current_user, require_role
import checking
 
router = APIRouter(prefix="/api/moderation", tags=["Moderation & Admin"])
 

 

@router.post("/request", response_model=checking.ModerationResponse)
def create_moderation_request(
    req_in: checking.ModerationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_req = ModerationRequest(
        user_id=current_user.id,
        topic=req_in.topic,
        message=req_in.message
    )
    db.add(new_req)
    db.commit()
    db.refresh(new_req)
    return new_req
 
# 2. Админ видит список всех запросов
@router.get("/requests", response_model=List[checking.ModerationResponse])
def get_all_requests(
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    return db.query(ModerationRequest).all()
 

@router.patch("/requests/{req_id}", response_model=checking.ModerationResponse)
def process_request(
    req_id: int,
    data: checking.ModerationProcess,
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    req = db.query(ModerationRequest).filter(ModerationRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Запрос не найден")
    
    req.status = data.status
    req.admin_comment = data.admin_comment
    db.commit()
    db.refresh(req)
    return req
