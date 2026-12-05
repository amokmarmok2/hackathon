from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from DB import get_db, EWasteRequest, User
from security import get_current_user
import checking

router = APIRouter(prefix="/api/ewaste", tags=["E-Waste"])


@router.post("", response_model=checking.EWasteResponse, status_code=status.HTTP_201_CREATED)
def create_ewaste_request(
    ewaste_in: checking.EWasteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_request = EWasteRequest(
        device_type=ewaste_in.device_type,
        condition=ewaste_in.condition,
        address=ewaste_in.address,
        owner_id=current_user.id
    )
    db.add(new_request)
    db.commit()
    db.refresh(new_request)
    return new_request


@router.get("/my", response_model=List[checking.EWasteResponse])
def get_my_ewaste_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(EWasteRequest).filter(EWasteRequest.owner_id == current_user.id).all()


@router.get("", response_model=List[checking.EWasteResponse])
def get_all_ewaste_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role in ["admin", "company manager"]:
        return db.query(EWasteRequest).all()
    return db.query(EWasteRequest).filter(EWasteRequest.status != "resolved").all()


@router.patch("/{ewaste_id}/status", response_model=checking.EWasteResponse)
def update_ewaste_status(
    ewaste_id: int,
    status_update: checking.EcoProblemUpdateStatus,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    request = db.query(EWasteRequest).filter(EWasteRequest.id == ewaste_id).first()
    if not request:
        raise HTTPException(status_code=404, detail="Заявка не найдена")

    allowed_roles = ["admin", "company manager", "trusted volunteer", "verifed volunteer"]
    if request.owner_id != current_user.id and current_user.role not in allowed_roles:
        raise HTTPException(status_code=403, detail="У вас нет прав изменять статус этой заявки")

    request.status = status_update.status
    db.commit()
    db.refresh(request)
    return request
