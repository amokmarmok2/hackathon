import re
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import create_engine, String, ForeignKey, Boolean, Float, Integer, Text
from sqlalchemy.orm import declarative_base, sessionmaker, validates, Mapped, mapped_column
from email_validator import validate_email as check_email, EmailNotValidError

from config import settings

Base = declarative_base()

ALLOWED_ROLES = ("resident", "executor", "coordinator", "client", "admin")

ALLOWED_PROBLEM_STATUSES = (
    "reported",
    "verified",
    "rejected",
    "hazardous",
    "assigned",
    "in_progress",
    "review_pending",
    "rework",
    "completed",
)

# Строгая машина состояний (допустимые переходы)
ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "reported": {"verified", "rejected", "hazardous"},
    "verified": {"assigned", "rejected", "hazardous"},
    "rejected": set(),
    "hazardous": {"completed"},  # закрывается спецслужбами / админом
    "assigned": {"in_progress", "rejected"},
    "in_progress": {"review_pending"},
    "review_pending": {"completed", "rework"},
    "rework": {"review_pending"},
    "completed": set(),
}


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True)
    NS: Mapped[str] = mapped_column()
    Phone: Mapped[str] = mapped_column(String(16), unique=True)
    Email: Mapped[str] = mapped_column(unique=True)
    BIO: Mapped[Optional[str]] = mapped_column(nullable=True)
    Password_hash: Mapped[str] = mapped_column()
    role: Mapped[str] = mapped_column(default="resident")
    verified_hours: Mapped[float] = mapped_column(Float, default=0.0)
    earned_payout: Mapped[float] = mapped_column(Float, default=0.0)
    device_id: Mapped[Optional[str]] = mapped_column(nullable=True)

    @validates("role")
    def validate_role(self, key, value):
        if value not in ALLOWED_ROLES:
            raise ValueError(f"Недопустимая роль: {value}")
        return value

    @validates("Phone")
    def validate_phone(self, key, phone):
        if not re.match(r"^\+7\d{10}$", phone):
            raise ValueError("Телефон должен быть в формате +7XXXXXXXXXX")
        return phone

    @validates("Email")
    def validate_email(self, key, email):
        try:
            valid = check_email(email, check_deliverability=False)
            return valid.normalized
        except EmailNotValidError:
            raise ValueError("Некорректный формат Email")


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    description: Mapped[Optional[str]] = mapped_column(nullable=True)
    contacts: Mapped[str] = mapped_column()
    owner_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))


class CarrierSlot(Base):
    __tablename__ = "carrier_slots"

    id: Mapped[int] = mapped_column(primary_key=True)
    carrier_name: Mapped[str] = mapped_column()
    slot_window: Mapped[str] = mapped_column()
    district: Mapped[str] = mapped_column(default="Алмалинский")
    capacity: Mapped[int] = mapped_column(Integer, default=5)
    current_load: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(default="open")  # open | full | closed

    @validates("status")
    def validate_slot_status(self, key, value):
        if value not in ("open", "full", "closed"):
            raise ValueError("Недопустимый статус слота")
        return value


class EcoProblem(Base):
    __tablename__ = "eco_problems"

    id: Mapped[int] = mapped_column(primary_key=True)
    coordinates: Mapped[str] = mapped_column()
    district: Mapped[str] = mapped_column(default="Центр")
    project_name: Mapped[str] = mapped_column(default="Пилот Алматы")
    description: Mapped[Optional[str]] = mapped_column(nullable=True, default="")
    status: Mapped[str] = mapped_column(default="reported")

    author_id: Mapped[Optional[int]] = mapped_column(ForeignKey("accounts.id"), nullable=True)
    device_id: Mapped[Optional[str]] = mapped_column(nullable=True)
    executor_id: Mapped[Optional[int]] = mapped_column(ForeignKey("accounts.id"), nullable=True)
    carrier_slot_id: Mapped[Optional[int]] = mapped_column(ForeignKey("carrier_slots.id"), nullable=True)
    carrier_slot: Mapped[Optional[str]] = mapped_column(nullable=True)

    work_mode: Mapped[Optional[str]] = mapped_column(nullable=True)  # paid | volunteer
    payout_amount: Mapped[float] = mapped_column(Float, default=0.0)
    volunteer_hours: Mapped[float] = mapped_column(Float, default=0.0)
    payout_unlocked: Mapped[bool] = mapped_column(Boolean, default=False)

    # Жёсткое разделение оценки и факта
    estimated_weight_kg: Mapped[float] = mapped_column(Float, default=15.0)
    estimated_volume_m3: Mapped[float] = mapped_column(Float, default=0.25)
    actual_weight_kg: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    actual_volume_m3: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # AI-смета и безопасность
    fractions: Mapped[Optional[str]] = mapped_column(nullable=True)
    scale: Mapped[Optional[str]] = mapped_column(nullable=True)
    scale_label: Mapped[Optional[str]] = mapped_column(nullable=True)
    bags_120l: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    gloves_pairs: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_hazardous: Mapped[bool] = mapped_column(Boolean, default=False)
    hazard_reason: Mapped[Optional[str]] = mapped_column(nullable=True)
    ai_advice: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Медиа (хранение файлов на диске, в БД только путь, хэш и метаданные)
    photo_path: Mapped[Optional[str]] = mapped_column(nullable=True)
    photo_hash: Mapped[Optional[str]] = mapped_column(nullable=True)
    photo_uploaded_at: Mapped[Optional[str]] = mapped_column(nullable=True)

    after_photo_path: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_photo_hash: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_uploaded_at: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_coordinates: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_server_timestamp: Mapped[Optional[str]] = mapped_column(nullable=True)
    gps_distance_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    exif_timestamp: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Причины отклонения / доработки / жалобы / дедупликация
    rejection_reason: Mapped[Optional[str]] = mapped_column(nullable=True)
    rework_comment: Mapped[Optional[str]] = mapped_column(nullable=True)
    is_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    flag_reason: Mapped[Optional[str]] = mapped_column(nullable=True)
    confirmations_count: Mapped[int] = mapped_column(Integer, default=1)

    created_at: Mapped[str] = mapped_column(default=utc_now_iso)
    completed_at: Mapped[Optional[str]] = mapped_column(nullable=True)

    @validates("status")
    def validate_status(self, key, value):
        if value not in ALLOWED_PROBLEM_STATUSES:
            raise ValueError(f"Недопустимый статус заявки: {value}")
        return value


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    role: Mapped[str] = mapped_column(default="anonymous")
    action: Mapped[str] = mapped_column()
    entity_type: Mapped[str] = mapped_column(default="eco_problem")
    entity_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    old_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    new_value: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    timestamp: Mapped[str] = mapped_column(default=utc_now_iso)


class ProjectTask(Base):
    __tablename__ = "projects_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column()
    description: Mapped[str] = mapped_column()
    date: Mapped[str] = mapped_column()
    people_needed: Mapped[int] = mapped_column()
    creator_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    eco_problem_id: Mapped[Optional[int]] = mapped_column(ForeignKey("eco_problems.id"), nullable=True)


class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[Optional[str]] = mapped_column(nullable=True)
    max_members: Mapped[int] = mapped_column()
    project_id: Mapped[int] = mapped_column(ForeignKey("projects_tasks.id"))
    leader_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))


class TeamMember(Base):
    __tablename__ = "team_members"
    user_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), primary_key=True)
    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), primary_key=True)


class OrgInvitation(Base):
    __tablename__ = "org_invitations"

    id: Mapped[int] = mapped_column(primary_key=True)
    org_id: Mapped[int] = mapped_column(ForeignKey("organizations.id"))
    user_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    status: Mapped[str] = mapped_column(default="pending")


engine = create_engine(settings.DATABASE_URL, echo=False, pool_pre_ping=True)
Session = sessionmaker(autoflush=False, bind=engine)


def get_db():
    db = Session()
    try:
        yield db
    finally:
        db.close()
