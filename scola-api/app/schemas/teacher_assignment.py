import uuid
from app.schemas.common import ORMModel


class TeacherAssignmentBase(ORMModel):
    staff_id: uuid.UUID
    subject_id: uuid.UUID
    term_id: uuid.UUID


class TeacherAssignmentCreate(TeacherAssignmentBase):
    pass


class TeacherAssignmentOut(TeacherAssignmentBase):
    id: uuid.UUID
