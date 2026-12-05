from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from DB import get_db, CarrierSlot, User
from security import require_role
from audit import write_audit_log
import checking

router = APIRouter(prefix="/api/slots", tags=["Carrier Slots"])


@router.get("", response_model=List[checking.CarrierSlotResponse])
def list_slots(db: Session = Depends(get_db)):
    return db.query(CarrierSlot).order_by(CarrierSlot.id.asc()).all()


@router.post("", response_model=checking.CarrierSlotResponse, status_code=status.HTTP_201_CREATED)
def create_slot(
    payload: checking.CarrierSlotCreate,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    slot = CarrierSlot(
        carrier_name=payload.carrier_name,
        slot_window=payload.slot_window,
        district=payload.district,
        capacity=payload.capacity,
        current_load=0,
        status="open",
    )
    db.add(slot)
    db.commit()
    db.refresh(slot)
    write_audit_log(
        db,
        user=current_user,
        action="carrier_slot_created",
        entity_type="carrier_slot",
        entity_id=slot.id,
        new_value=f"{slot.carrier_name} ({slot.slot_window})",
    )
    db.commit()
    return slot


@router.patch("/{slot_id}/close", response_model=checking.CarrierSlotResponse)
def close_slot(
    slot_id: int,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    slot = db.query(CarrierSlot).filter(CarrierSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Слот не найден")
    old = slot.status
    slot.status = "closed"
    write_audit_log(
        db,
        user=current_user,
        action="carrier_slot_closed",
        entity_type="carrier_slot",
        entity_id=slot.id,
        old_value=old,
        new_value="closed",
    )
    db.commit()
    db.refresh(slot)
    return slot

