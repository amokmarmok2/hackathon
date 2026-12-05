from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from DB import get_db, Organization, User, OrgInvitation
from security import get_current_user, require_role
import checking

router = APIRouter(prefix="/api/organizations", tags=["Organizations"])


@router.post("", response_model=checking.OrganizationResponse, status_code=status.HTTP_201_CREATED)
def create_organization(
    org_in: checking.OrganizationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    new_org = Organization(
        name=org_in.name,
        description=org_in.description,
        contacts=org_in.contacts,
        owner_id=current_user.id,
    )
    db.add(new_org)
    db.commit()
    db.refresh(new_org)
    return new_org


@router.get("", response_model=List[checking.OrganizationResponse])
def get_all_organizations(db: Session = Depends(get_db)):
    return db.query(Organization).all()


@router.post("/{org_id}/invite/{user_id}")
def invite_to_organization(
    org_id: int,
    user_id: int,
    current_user: User = Depends(require_role(["client", "coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    new_invite = OrgInvitation(org_id=org_id, user_id=user_id, status="pending")
    db.add(new_invite)
    db.commit()
    return {"message": "Приглашение отправлено"}


@router.get("/my-invites", response_model=List[checking.OrgInvitationResponse])
def get_my_invites(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(OrgInvitation).filter(OrgInvitation.user_id == current_user.id).all()


@router.patch("/invites/{invite_id}/accept")
def respond_to_invite(
    invite_id: int,
    status_update: checking.InviteStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    invite = db.query(OrgInvitation).filter(
        OrgInvitation.id == invite_id,
        OrgInvitation.user_id == current_user.id,
    ).first()
    if not invite:
        raise HTTPException(status_code=404, detail="Приглашение не найдено")

    invite.status = status_update.status
    db.commit()
    return {"message": f"Статус приглашения изменен на {status_update.status}"}
