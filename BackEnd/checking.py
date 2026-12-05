from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional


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
    password: str = Field(min_length=6)
    BIO: Optional[str] = None
    device_id: Optional[str] = None


class QuickEmailRequest(BaseModel):
    Email: EmailStr


class QuickEmailVerify(BaseModel):
    Email: EmailStr
    code: str = Field(pattern=r"^\d{6}$")
    NS: Optional[str] = None
    device_id: Optional[str] = None


class UserUpdate(BaseModel):
    NS: Optional[str] = Field(None, pattern=r"^[a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s-]{2,100}$")
    BIO: Optional[str] = None


class UserRoleUpdate(BaseModel):
    role: str = Field(pattern=r"^(resident|executor|coordinator|client|admin)$")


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


class OrganizationResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    contacts: str
    owner_id: int

    model_config = ConfigDict(from_attributes=True)


class OrgInvitationResponse(BaseModel):
    id: int
    org_id: int
    user_id: int
    status: str

    model_config = ConfigDict(from_attributes=True)


class InviteStatusUpdate(BaseModel):
    status: str = Field(pattern=r"^(accepted|reject)$")


# --- Слоты перевозчиков (Этап 2) ---

class CarrierSlotCreate(BaseModel):
    carrier_name: str = Field(min_length=2, max_length=120)
    slot_window: str = Field(min_length=3, max_length=120)
    district: str = Field(default="Алмалинский", max_length=80)
    capacity: int = Field(default=5, ge=1, le=100)


class CarrierSlotResponse(BaseModel):
    id: int
    carrier_name: str
    slot_window: str
    district: str
    capacity: int
    current_load: int
    status: str

    model_config = ConfigDict(from_attributes=True)


# --- Заявки и строгая машина состояний ---

class EcoProblemCreate(BaseModel):
    coordinates: str
    district: Optional[str] = "Центр"
    project_name: Optional[str] = "Пилот Алматы"
    description: Optional[str] = ""
    device_id: Optional[str] = None
    fractions: Optional[str] = None
    scale: Optional[str] = "small"
    scale_label: Optional[str] = None
    bags_120l: Optional[int] = 2
    gloves_pairs: Optional[int] = 2
    estimated_weight_kg: Optional[float] = 15.0
    estimated_volume_m3: Optional[float] = 0.25
    is_hazardous: Optional[bool] = False
    hazard_reason: Optional[str] = None
    ai_advice: Optional[str] = None
    photo_path: Optional[str] = None
    photo_hash: Optional[str] = None
    photo_uploaded_at: Optional[str] = None
    exif_timestamp: Optional[str] = None


class VerifyDecision(BaseModel):
    approved: bool
    reason: Optional[str] = None


class AssignSlotRequest(BaseModel):
    carrier_slot_id: int
    executor_id: Optional[int] = None


class TakeWorkRequest(BaseModel):
    work_mode: str = Field(pattern=r"^(paid|volunteer)$")


class CompleteWorkRequest(BaseModel):
    after_photo_path: str
    after_photo_hash: Optional[str] = None
    after_coordinates: str
    exif_timestamp: Optional[str] = None


class ReworkRequest(BaseModel):
    comment: str = Field(min_length=3, max_length=500)


class ConfirmCompletedRequest(BaseModel):
    actual_weight_kg: Optional[float] = Field(None, gt=0, le=50000)
    actual_volume_m3: Optional[float] = Field(None, gt=0, le=500)


class FlagProblemRequest(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


class EcoProblemResponse(BaseModel):
    id: int
    coordinates: str
    district: str
    project_name: str
    description: Optional[str] = ""
    status: str
    author_id: Optional[int] = None
    device_id: Optional[str] = None
    executor_id: Optional[int] = None
    carrier_slot_id: Optional[int] = None
    carrier_slot: Optional[str] = None
    work_mode: Optional[str] = None
    payout_amount: float = 0.0
    volunteer_hours: float = 0.0
    payout_unlocked: bool = False
    estimated_weight_kg: float = 15.0
    estimated_volume_m3: float = 0.25
    actual_weight_kg: Optional[float] = None
    actual_volume_m3: Optional[float] = None
    fractions: Optional[str] = None
    scale: Optional[str] = None
    scale_label: Optional[str] = None
    bags_120l: Optional[int] = None
    gloves_pairs: Optional[int] = None
    is_hazardous: bool = False
    hazard_reason: Optional[str] = None
    ai_advice: Optional[str] = None
    photo_path: Optional[str] = None
    photo_hash: Optional[str] = None
    photo_uploaded_at: Optional[str] = None
    after_photo_path: Optional[str] = None
    after_photo_hash: Optional[str] = None
    after_uploaded_at: Optional[str] = None
    after_coordinates: Optional[str] = None
    after_server_timestamp: Optional[str] = None
    gps_distance_m: Optional[float] = None
    exif_timestamp: Optional[str] = None
    rejection_reason: Optional[str] = None
    rework_comment: Optional[str] = None
    is_flagged: bool = False
    flag_reason: Optional[str] = None
    confirmations_count: int = 1
    created_at: str
    completed_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    role: str
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    reason: Optional[str] = None
    timestamp: str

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
