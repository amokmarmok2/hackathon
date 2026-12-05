import re
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import create_engine, String, ForeignKey, Boolean, Float, Integer, text
from sqlalchemy.orm import declarative_base, sessionmaker, validates, Mapped, mapped_column
from email_validator import validate_email as check_email, EmailNotValidError

Base = declarative_base()

error_404 = "Error 404, status not found in our data base"
error_101 = "Error 101, pattern is not coincidence"

ALLOWED_ROLES = ("guest", "executor", "b2b_client", "dispatcher")
ALLOWED_PROBLEM_STATUSES = (
    "awaiting_slot",
    "available",
    "in_progress",
    "bags_collected",
    "pickup_confirmed",
    "hazardous_forwarded",
)


class User(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True)
    NS: Mapped[str] = mapped_column()
    Phone: Mapped[str] = mapped_column(String(16), unique=True)
    Email: Mapped[str] = mapped_column(unique=True)
    BIO: Mapped[Optional[str]] = mapped_column(nullable=True)
    Password_hash: Mapped[str] = mapped_column()
    role: Mapped[str] = mapped_column(default="executor")
    verified_hours: Mapped[float] = mapped_column(Float, default=0.0)
    earned_payout: Mapped[float] = mapped_column(Float, default=0.0)
    device_id: Mapped[Optional[str]] = mapped_column(nullable=True)

    @validates("role")
    def validate_role(self, key, value):
        assert value in ALLOWED_ROLES, error_404
        return value

    @validates("Phone")
    def validate_phone(self, key, phone):
        pattern = r"^\+7\d{10}$"
        if not re.match(pattern, phone):
            raise ValueError(error_101)
        return phone

    @validates("Email")
    def validate_email(self, key, email):
        try:
            valid = check_email(email, check_deliverability=False)
            return valid.normalized
        except EmailNotValidError:
            raise ValueError(error_101)


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    description: Mapped[Optional[str]] = mapped_column(nullable=True)
    contacts: Mapped[str] = mapped_column()
    owner_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))


class EcoProblem(Base):
    __tablename__ = "eco_problems"

    id: Mapped[int] = mapped_column(primary_key=True)
    coordinates: Mapped[str] = mapped_column()
    description: Mapped[Optional[str]] = mapped_column(nullable=True, default="")
    photo_url: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_photo_url: Mapped[Optional[str]] = mapped_column(nullable=True)
    status: Mapped[str] = mapped_column(default="awaiting_slot")

    author_id: Mapped[Optional[int]] = mapped_column(ForeignKey("accounts.id"), nullable=True)
    device_id: Mapped[Optional[str]] = mapped_column(nullable=True)
    executor_id: Mapped[Optional[int]] = mapped_column(ForeignKey("accounts.id"), nullable=True)

    work_mode: Mapped[Optional[str]] = mapped_column(nullable=True)  # paid | volunteer
    payout_amount: Mapped[float] = mapped_column(Float, default=0.0)
    volunteer_hours: Mapped[float] = mapped_column(Float, default=0.0)
    payout_unlocked: Mapped[bool] = mapped_column(Boolean, default=False)

    # AI-смета
    fractions: Mapped[Optional[str]] = mapped_column(nullable=True)
    scale: Mapped[Optional[str]] = mapped_column(nullable=True)  # small | medium | large
    scale_label: Mapped[Optional[str]] = mapped_column(nullable=True)
    bags_120l: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    gloves_pairs: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    estimated_kg: Mapped[float] = mapped_column(Float, default=15.0)
    is_hazardous: Mapped[bool] = mapped_column(Boolean, default=False)
    hazard_reason: Mapped[Optional[str]] = mapped_column(nullable=True)
    trash_type: Mapped[Optional[str]] = mapped_column(nullable=True)
    pollution_score: Mapped[Optional[int]] = mapped_column(nullable=True)
    ai_advice: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Логистика (правило "собрали -> забрали")
    carrier_slot: Mapped[Optional[str]] = mapped_column(nullable=True)

    # Аудит До / После
    created_at: Mapped[Optional[str]] = mapped_column(
        nullable=True, default=lambda: datetime.now(timezone.utc).isoformat()
    )
    after_coordinates: Mapped[Optional[str]] = mapped_column(nullable=True)
    after_timestamp: Mapped[Optional[str]] = mapped_column(nullable=True)
    gps_distance_m: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    exif_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    pickup_confirmed_at: Mapped[Optional[str]] = mapped_column(nullable=True)

    @validates("status")
    def validate_status(self, key, value):
        assert value in ALLOWED_PROBLEM_STATUSES, error_404
        return value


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

    @validates("status")
    def validate_status(self, key, value):
        assert value in ["pending", "accepted", "reject"], error_404
        return value


engine = create_engine("sqlite:///CompanyofVolonteer.db", echo=False)
Base.metadata.create_all(engine)
Session = sessionmaker(autoflush=False, bind=engine)


def migrate_db():
    """Безопасная миграция существующей SQLite БД под новую схему."""
    with engine.begin() as conn:
        # Удаляем устаревшие таблицы
        conn.execute(text("DROP TABLE IF EXISTS e_waste_requests"))
        conn.execute(text("DROP TABLE IF EXISTS moderation_requests"))

        # Добавляем недостающие колонки в accounts
        acc_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(accounts)")).fetchall()}
        for col, ddl in [
            ("verified_hours", "FLOAT DEFAULT 0.0"),
            ("earned_payout", "FLOAT DEFAULT 0.0"),
            ("device_id", "TEXT"),
        ]:
            if col not in acc_cols:
                conn.execute(text(f"ALTER TABLE accounts ADD COLUMN {col} {ddl}"))

        # Мигрируем 6 старых ролей в 3 новых статуса
        conn.execute(text("UPDATE accounts SET role = 'guest' WHERE role = 'basic user'"))
        conn.execute(
            text(
                "UPDATE accounts SET role = 'executor' "
                "WHERE role IN ('unverifed volunteer', 'verifed volunteer', 'trusted volunteer')"
            )
        )
        conn.execute(
            text(
                "UPDATE accounts SET role = 'b2b_client' "
                "WHERE role IN ('company manager', 'admin')"
            )
        )

        # Добавляем недостающие колонки в eco_problems
        prob_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(eco_problems)")).fetchall()}
        new_prob_cols = [
            ("after_photo_url", "TEXT"),
            ("device_id", "TEXT"),
            ("executor_id", "INTEGER"),
            ("work_mode", "TEXT"),
            ("payout_amount", "FLOAT DEFAULT 0.0"),
            ("volunteer_hours", "FLOAT DEFAULT 0.0"),
            ("payout_unlocked", "BOOLEAN DEFAULT 0"),
            ("fractions", "TEXT"),
            ("scale", "TEXT"),
            ("scale_label", "TEXT"),
            ("bags_120l", "INTEGER"),
            ("gloves_pairs", "INTEGER"),
            ("estimated_kg", "FLOAT DEFAULT 15.0"),
            ("is_hazardous", "BOOLEAN DEFAULT 0"),
            ("hazard_reason", "TEXT"),
            ("carrier_slot", "TEXT"),
            ("created_at", "TEXT"),
            ("after_coordinates", "TEXT"),
            ("after_timestamp", "TEXT"),
            ("gps_distance_m", "FLOAT"),
            ("exif_verified", "BOOLEAN DEFAULT 0"),
            ("pickup_confirmed_at", "TEXT"),
        ]
        for col, ddl in new_prob_cols:
            if col not in prob_cols:
                conn.execute(text(f"ALTER TABLE eco_problems ADD COLUMN {col} {ddl}"))

        # Мигрируем старые статусы проблем
        conn.execute(text("UPDATE eco_problems SET status = 'available' WHERE status = 'open'"))
        conn.execute(text("UPDATE eco_problems SET status = 'in_progress' WHERE status = 'in progress'"))
        conn.execute(text("UPDATE eco_problems SET status = 'pickup_confirmed' WHERE status = 'resolved'"))
        conn.execute(
            text(
                "UPDATE eco_problems SET carrier_slot = 'Слот #1 · ЭкоЛогистик (авто)' "
                "WHERE status = 'available' AND carrier_slot IS NULL"
            )
        )

        # Если в старой таблице author_id был NOT NULL, пересоздаем таблицу с nullable author_id
        prob_info = conn.execute(text("PRAGMA table_info(eco_problems)")).fetchall()
        author_col = next((r for r in prob_info if r[1] == "author_id"), None)
        if author_col and author_col[3] == 1:
            col_names = [r[1] for r in prob_info]
            cols_csv = ", ".join(col_names)
            conn.execute(text("ALTER TABLE eco_problems RENAME TO eco_problems_old"))
            EcoProblem.__table__.create(bind=conn)
            conn.execute(text(f"INSERT INTO eco_problems ({cols_csv}) SELECT {cols_csv} FROM eco_problems_old"))
            conn.execute(text("DROP TABLE eco_problems_old"))


migrate_db()


def get_db():
    db = Session()
    try:
        yield db
    finally:
        db.close()
