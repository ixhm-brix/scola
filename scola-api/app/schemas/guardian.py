import uuid
from pydantic import Field
from app.schemas.common import ORMModel
from app.models.guardian import GuardianRelationship


class GuardianBase(ORMModel):
    student_id: uuid.UUID
    first_name: str
    last_name: str
    phone: str
    email: str | None = None
    relationship_type: GuardianRelationship = Field(alias="relationship")
    is_primary: bool = False


class GuardianCreate(GuardianBase):
    pass


class GuardianUpdate(ORMModel):
    first_name: str | None = None
    last_name: str | None = None
    phone: str | None = None
    email: str | None = None
    relationship_type: GuardianRelationship | None = Field(default=None, alias="relationship")
    is_primary: bool | None = None


class GuardianOut(GuardianBase):
    id: uuid.UUID
