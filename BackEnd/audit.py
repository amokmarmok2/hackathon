from typing import Optional
from sqlalchemy.orm import Session
from DB import AuditLog, User, utc_now_iso


def write_audit_log(
    db: Session,
    *,
    user: Optional[User],
    action: str,
    entity_type: str = "eco_problem",
    entity_id: Optional[int] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
    reason: Optional[str] = None,
):
    entry = AuditLog(
        user_id=user.id if user else None,
        role=user.role if user else "resident_guest",
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_value=old_value,
        new_value=new_value,
        reason=reason,
        timestamp=utc_now_iso(),
    )
    db.add(entry)

