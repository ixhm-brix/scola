import uuid
from app.schemas.common import ORMModel


class SubjectBase(ORMModel):
    class_id: uuid.UUID
    name: str
    code: str
    is_active: bool = True


class SubjectCreate(SubjectBase):
    pass


class SubjectUpdate(ORMModel):
    name: str | None = None
    code: str | None = None
    is_active: bool | None = None


class SubjectOut(SubjectBase):
    id: uuid.UUID
