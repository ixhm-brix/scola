import uuid
from datetime import datetime
from decimal import Decimal
from app.schemas.common import ORMModel
from app.models.payment import PaymentMethod


class PaymentBase(ORMModel):
    invoice_id: uuid.UUID
    amount: Decimal
    method: PaymentMethod
    reference_number: str | None = None
    notes: str | None = None


class PaymentCreate(PaymentBase):
    pass


class PaymentOut(PaymentBase):
    id: uuid.UUID
    recorded_by: uuid.UUID | None = None
    paid_at: datetime
