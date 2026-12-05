from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional


# Блок 1: Аккаунты и Организации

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
    
    model_config = ConfigDict(from_attributes=True)

class UserCreate(BaseModel):
    NS: str = Field(pattern=r"^[a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s]{2,100}$")
    Phone: str = Field(pattern=r"^\+7\d{10}$")
    Email: EmailStr
    password: str
    BIO: Optional[str] = None

class UserUpdate(BaseModel):
    NS: Optional[str] = Field(None, pattern=r"^[a-zA-Zа-яА-ЯёЁәіңғүұқөһӘІҢҒҮҰҚӨҺ\s]{2,100}$")
    BIO: Optional[str] = None

class UserRoleUpdate(BaseModel):
    role: str

class UserResponse(BaseModel):
    id: int
    NS: str
    Phone: str
    Email: EmailStr
    BIO: Optional[str] = None
    role: str
    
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

# Блок 2: Основные функции сайта

class EcoProblemCreate(BaseModel):
    coordinates: str
    description: str
    photo_url: Optional[str] = None
    pollution_score: Optional[int] = None
    trash_type: Optional[str] = None
    ai_advice: Optional[str] = None

class EcoProblemUpdateStatus(BaseModel):
    status: str = Field(pattern=r"^(open|in progress|resolved)$")

class EcoProblemResponse(BaseModel):
    id: int
    coordinates: str
    description: str
    photo_url: Optional[str] = None
    status: str
    author_id: int
    pollution_score: Optional[int] = None
    trash_type: Optional[str] = None
    ai_advice: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class EWasteCreate(BaseModel):
    device_type: str
    condition: str = Field(pattern=r"^(recycle|parts)$")
    address: str


class EWasteResponse(BaseModel):
    id: int
    device_type: str
    condition: str
    address: str
    status: str
    owner_id: int
    
    model_config = ConfigDict(from_attributes=True)

# Блок 3: Проекты и Команды

class TaskCreate(BaseModel):
    title: str
    description: str
    date: str
    people_needed: int
    eco_problem_id: Optional[int] = None
    e_waste_id: Optional[int] = None

class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    date: str
    people_needed: int
    creator_id: int
    eco_problem_id: Optional[int] = None
    e_waste_id: Optional[int] = None
    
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

# Связующие таблицы

class TeamMemberResponse(BaseModel):
    user_id: int
    team_id: int
    
    model_config = ConfigDict(from_attributes=True)

class OrgInvitationResponse(BaseModel):
    id: int
    org_id: int
    user_id: int
    status: str
    
    model_config = ConfigDict(from_attributes=True)

class ModerationCreate(BaseModel):
    topic: str
    message: str

class ModerationResponse(BaseModel):
    id: int
    user_id: int
    topic: str
    message: str
    status: str
    admin_comment: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class ModerationProcess(BaseModel):
    status: str 
    admin_comment: str
class InviteStatusUpdate(BaseModel):
    status: str = Field(pattern=r"^(accepted|reject)$")