import uuid
from datetime import date
from app.schemas.common import ORMModel
from app.models.attendance import AttendanceStatus


class AttendanceBase(ORMModel):
    student_id: uuid.UUID
    subject_id: uuid.UUID
    date: date
    status: AttendanceStatus


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(ORMModel):
    status: AttendanceStatus | None = None


class AttendanceOut(AttendanceBase):
    id: uuid.UUID
    recorded_by: uuid.UUID | None = None
