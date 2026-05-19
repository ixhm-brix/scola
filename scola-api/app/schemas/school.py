import uuid
from app.schemas.common import ORMModel


class SchoolBase(ORMModel):
    name: str
    location: str | None = None
    logo_url: str | None = None
    phone: str | None = None
    email: str | None = None
    address: str | None = None
    is_active: bool = True


class SchoolCreate(SchoolBase):
    pass


class SchoolUpdate(ORMModel):
    name: str | None = None
    location: str | None = None
    logo_url: str | None = None
    phone: str | None = None
    email: str | None = None
    address: str | None = None
    is_active: bool | None = None


class SchoolOut(SchoolBase):
    id: uuid.UUID
