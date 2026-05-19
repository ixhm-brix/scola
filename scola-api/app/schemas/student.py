import uuid
from datetime import date
from app.schemas.common import ORMModel
from app.models.student import Gender


class StudentBase(ORMModel):
    class_id: uuid.UUID
    first_name: str
    last_name: str
    reg_number: str
    date_of_birth: date | None = None
    gender: Gender
    photo_url: str | None = None
    is_active: bool = True
    enrollment_date: date


class StudentCreate(StudentBase):
    pass


class StudentUpdate(ORMModel):
    class_id: uuid.UUID | None = None
    first_name: str | None = None
    last_name: str | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    photo_url: str | None = None
    is_active: bool | None = None


class StudentOut(StudentBase):
    id: uuid.UUID
