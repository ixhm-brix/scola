import uuid
from datetime import date
from app.schemas.common import ORMModel


class TermBase(ORMModel):
    year_id: uuid.UUID
    number: int
    start_date: date
    end_date: date
    is_current: bool = False


class TermCreate(TermBase):
    pass


class TermUpdate(ORMModel):
    number: int | None = None
    start_date: date | None = None
    end_date: date | None = None
    is_current: bool | None = None


class TermOut(TermBase):
    id: uuid.UUID
