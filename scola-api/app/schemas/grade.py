import uuid
from decimal import Decimal
from app.schemas.common import ORMModel
from app.models.grade import GradeType


class GradeBase(ORMModel):
    student_id: uuid.UUID
    subject_id: uuid.UUID
    term_id: uuid.UUID
    score: Decimal
    grade_type: GradeType


class GradeCreate(GradeBase):
    pass


class GradeUpdate(ORMModel):
    score: Decimal | None = None
    grade_type: GradeType | None = None


class GradeOut(GradeBase):
    id: uuid.UUID
    recorded_by: uuid.UUID | None = None
