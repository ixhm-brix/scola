import uuid
from pydantic import EmailStr
from app.schemas.common import ORMModel
from app.models.staff import StaffRole


class StaffBase(ORMModel):
    school_id: uuid.UUID
    first_name: str
    last_name: str
    email: EmailStr
    phone: str | None = None
    role: StaffRole
    is_active: bool = True
    avatar_url: str | None = None


class StaffCreate(StaffBase):
    password: str


class StaffUpdate(ORMModel):
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    role: StaffRole | None = None
    is_active: bool | None = None
    avatar_url: str | None = None


class StaffOut(StaffBase):
    id: uuid.UUID
