import uuid
from datetime import date
from decimal import Decimal
from app.schemas.common import ORMModel
from app.models.invoice import InvoiceStatus


class InvoiceBase(ORMModel):
    student_id: uuid.UUID
    term_id: uuid.UUID
    amount: Decimal
    paid_amount: Decimal = Decimal("0")
    status: InvoiceStatus = InvoiceStatus.PENDING
    due_date: date
    notes: str | None = None


class InvoiceCreate(ORMModel):
    student_id: uuid.UUID
    term_id: uuid.UUID
    amount: Decimal
    due_date: date
    notes: str | None = None


class InvoiceUpdate(ORMModel):
    amount: Decimal | None = None
    status: InvoiceStatus | None = None
    due_date: date | None = None
    notes: str | None = None


class InvoiceOut(InvoiceBase):
    id: uuid.UUID
