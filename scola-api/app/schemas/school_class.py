import uuid
from app.schemas.common import ORMModel


class SchoolClassBase(ORMModel):
    year_id: uuid.UUID
    name: str
    level: int
    capacity: int = 40


class SchoolClassCreate(SchoolClassBase):
    pass


class SchoolClassUpdate(ORMModel):
    name: str | None = None
    level: int | None = None
    capacity: int | None = None


class SchoolClassOut(SchoolClassBase):
    id: uuid.UUID
