from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional


class OrgInvitationResponse(BaseModel):
    id: int
    org_id: int
    user_id: int
    status: str

    model_config = ConfigDict(from_attributes=True)


class PublicUserResponse(BaseModel):
    id: int
    NS: str
    BIO: Optional[str] = None
    role: str
    verified_hours: float = 0.0
    earned_payout: float = 0.0

    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    NS: str = Field(pattern=r"^[a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s-]{2,100}$")
    Phone: str = Field(pattern=r"^\+7\d{10}$")
    Email: EmailStr
    password: str
    BIO: Optional[str] = None
    role: Optional[str] = Field("executor", pattern=r"^(guest|executor|b2b_client|dispatcher)$")
    device_id: Optional[str] = None


class QuickPhoneAuth(BaseModel):
    Phone: str = Field(pattern=r"^\+7\d{10}$")
    NS: Optional[str] = None
    role: Optional[str] = Field("guest", pattern=r"^(guest|executor|b2b_client|dispatcher)$")
    device_id: Optional[str] = None


class UserUpdate(BaseModel):
    NS: Optional[str] = Field(None, pattern=r"^[a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s-]{2,100}$")
    BIO: Optional[str] = None


class UserRoleUpdate(BaseModel):
    role: str = Field(pattern=r"^(guest|executor|b2b_client|dispatcher)$")


class UserResponse(BaseModel):
    id: int
    NS: str
    Phone: str
    Email: EmailStr
    BIO: Optional[str] = None
    role: str
    verified_hours: float = 0.0
    earned_payout: float = 0.0

    model_config = ConfigDict(from_attributes=True)


class OrganizationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    contacts: str


class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    contacts: Optional[str] = None


class OrganizationResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    contacts: str
    owner_id: int

    model_config = ConfigDict(from_attributes=True)


# --- Эко-точки и верификация До/После ---

class EcoProblemCreate(BaseModel):
    coordinates: str
    description: Optional[str] = ""
    photo_url: Optional[str] = None
    device_id: Optional[str] = None
    fractions: Optional[str] = None
    scale: Optional[str] = "small"
    scale_label: Optional[str] = None
    bags_120l: Optional[int] = 2
    gloves_pairs: Optional[int] = 2
    estimated_kg: Optional[float] = 15.0
    is_hazardous: Optional[bool] = False
    hazard_reason: Optional[str] = None
    pollution_score: Optional[int] = 0
    trash_type: Optional[str] = None
    ai_advice: Optional[str] = None
    carrier_slot: Optional[str] = None


class CarrierSlotAssign(BaseModel):
    carrier_slot: str


class TakeWorkRequest(BaseModel):
    work_mode: str = Field(pattern=r"^(paid|volunteer)$")


class CompleteWorkRequest(BaseModel):
    after_photo_url: str
    after_coordinates: str
    after_timestamp: Optional[str] = None
    exif_timestamp: Optional[str] = None


class EcoProblemUpdateStatus(BaseModel):
    status: str = Field(
        pattern=r"^(awaiting_slot|available|in_progress|bags_collected|pickup_confirmed|hazardous_forwarded)$"
    )


class EcoProblemResponse(BaseModel):
    id: int
    coordinates: str
    description: Optional[str] = ""
    photo_url: Optional[str] = None
    after_photo_url: Optional[str] = None
    status: str
    author_id: Optional[int] = None
    device_id: Optional[str] = None
    executor_id: Optional[int] = None
    work_mode: Optional[str] = None
    payout_amount: float = 0.0
    volunteer_hours: float = 0.0
    payout_unlocked: bool = False
    fractions: Optional[str] = None
    scale: Optional[str] = None
    scale_label: Optional[str] = None
    bags_120l: Optional[int] = None
    gloves_pairs: Optional[int] = None
    estimated_kg: float = 15.0
    is_hazardous: bool = False
    hazard_reason: Optional[str] = None
    pollution_score: Optional[int] = None
    trash_type: Optional[str] = None
    ai_advice: Optional[str] = None
    carrier_slot: Optional[str] = None
    created_at: Optional[str] = None
    after_coordinates: Optional[str] = None
    after_timestamp: Optional[str] = None
    gps_distance_m: Optional[float] = None
    exif_verified: bool = False
    pickup_confirmed_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# --- Задачи и Команды ---

class TaskCreate(BaseModel):
    title: str
    description: str
    date: str
    people_needed: int
    eco_problem_id: Optional[int] = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    date: str
    people_needed: int
    creator_id: int
    eco_problem_id: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class TeamCreate(BaseModel):
    name: Optional[str] = None
    max_members: int
    project_id: int


class TeamResponse(BaseModel):
    id: int
    name: Optional[str] = None
    max_members: int
    project_id: int
    leader_id: int

    model_config = ConfigDict(from_attributes=True)


class TeamMemberResponse(BaseModel):
    user_id: int
    team_id: int

    model_config = ConfigDict(from_attributes=True)


class InviteStatusUpdate(BaseModel):
    status: str = Field(pattern=r"^(accepted|reject)$")
