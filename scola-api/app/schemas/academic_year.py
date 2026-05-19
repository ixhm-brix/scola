import uuid
from app.schemas.common import ORMModel


class AcademicYearBase(ORMModel):
    school_id: uuid.UUID
    label: str
    is_active: bool = False


class AcademicYearCreate(AcademicYearBase):
    pass


class AcademicYearUpdate(ORMModel):
    label: str | None = None
    is_active: bool | None = None


class AcademicYearOut(AcademicYearBase):
    id: uuid.UUID
