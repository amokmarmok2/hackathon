import re
from typing import Optional
from sqlalchemy import create_engine, String, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, validates, Mapped, mapped_column
from email_validator import validate_email as check_email, EmailNotValidError

Base = declarative_base()

# Errors
error_404 = "Error 404, status not found in our data base"
error_101 = "Error 101, pattern is not coincidence"

# Блок 1 (Пользователи)
class User(Base):
    __tablename__ = "accounts"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    NS: Mapped[str] = mapped_column()
    Phone: Mapped[str] = mapped_column(String(12), unique=True)
    Email: Mapped[str] = mapped_column(unique=True)
    BIO: Mapped[Optional[str]] = mapped_column()
    Password_hash: Mapped[str] = mapped_column()
    role: Mapped[str] = mapped_column(default="basic user")

    @validates("role")
    def validate_role(self, key, value):
        assert value in ['basic user', 'unverifed volunteer', "verifed volunteer", "trusted volunteer", "company manager", "admin"], error_404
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
    description: Mapped[Optional[str]] = mapped_column()
    contacts: Mapped[str] = mapped_column()
    owner_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))

# Блок 2 (Функции сайта)
class EcoProblem(Base):
    __tablename__ = "eco_problems"

    id: Mapped[int] = mapped_column(primary_key=True)
    coordinates: Mapped[str] = mapped_column()
    description: Mapped[str] = mapped_column()
    photo_url: Mapped[Optional[str]] = mapped_column()
    status: Mapped[str] = mapped_column(default="open") 
    author_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    pollution_score: Mapped[Optional[int]] = mapped_column(nullable=True)
    trash_type: Mapped[Optional[str]] = mapped_column(nullable=True)
    ai_advice: Mapped[Optional[str]] = mapped_column(nullable=True)

    @validates("status")
    def validate_status(self, key, value):
        assert value in ["open", "in progress", "resolved"]
        return value

class EWasteRequest(Base):
    __tablename__ = "e_waste_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    device_type: Mapped[str] = mapped_column()
    condition: Mapped[str] = mapped_column() 
    address: Mapped[str] = mapped_column()
    status: Mapped[str] = mapped_column(default="pending")
    owner_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))

    @validates("condition")
    def validate_condition(self, key, value):
        assert value in ["recycle", "parts"], error_404
        return value

# Блок 3 (Управление функциями)
class ProjectTask(Base):
    __tablename__ = "projects_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column()
    description: Mapped[str] = mapped_column()
    date: Mapped[str] = mapped_column() # Позже можно заменить на тип Date
    people_needed: Mapped[int] = mapped_column()
    creator_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    eco_problem_id: Mapped[Optional[int]] = mapped_column(ForeignKey("eco_problems.id"))
    e_waste_id: Mapped[Optional[int]] = mapped_column(ForeignKey("e_waste_requests.id"))

class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[Optional[str]] = mapped_column()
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
    
class ModerationRequest(Base):
    __tablename__ = "moderation_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    topic: Mapped[str] = mapped_column() # Например: "rank_up", "complaint", "other"
    message: Mapped[str] = mapped_column()
    status: Mapped[str] = mapped_column(default="pending") # pending, approved, rejected
    admin_comment: Mapped[Optional[str]] = mapped_column()

# Управление базой данных
engine = create_engine('sqlite:///CompanyofVolonteer.db', echo=False)
Base.metadata.create_all(engine)
Session = sessionmaker(autoflush=False, bind=engine)

def get_db():
    db = Session()
    try:
        yield db
    finally:
        db.close()