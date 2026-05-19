import uuid
from datetime import date, datetime

from app.schemas.common import ORMModel
from app.models.infraction import InfractionCategory, InfractionSeverity, InfractionStatus


class InfractionBase(ORMModel):
    student_id: uuid.UUID
    date: date
    category: InfractionCategory
    severity: InfractionSeverity
    description: str
    status: InfractionStatus = InfractionStatus.OPEN
    resolution_notes: str | None = None


class InfractionCreate(ORMModel):
    student_id: uuid.UUID
    date: date
    category: InfractionCategory
    severity: InfractionSeverity
    description: str


class InfractionUpdate(ORMModel):
    category: InfractionCategory | None = None
    severity: InfractionSeverity | None = None
    description: str | None = None
    status: InfractionStatus | None = None
    resolution_notes: str | None = None


class InfractionOut(InfractionBase):
    id: uuid.UUID
    recorded_by: uuid.UUID | None = None
    resolved_at: datetime | None = None
