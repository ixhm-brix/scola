from decimal import Decimal
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.invoice import Invoice, InvoiceStatus
from app.models.payment import Payment
from app.models.staff import Staff, StaffRole
from app.schemas.common import Page, make_page
from app.schemas.payment import PaymentCreate, PaymentOut

router = APIRouter()


@router.get("", response_model=Page[PaymentOut], dependencies=[Depends(get_current_user)])
async def list_payments(
    invoice_id: UUID | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Payment)
    count = select(func.count(Payment.id))
    if invoice_id:
        stmt = stmt.where(Payment.invoice_id == invoice_id)
        count = count.where(Payment.invoice_id == invoice_id)
    total = await db.scalar(count)
    rows = (
        await db.execute(stmt.order_by(Payment.paid_at.desc()).offset(pg["offset"]).limit(pg["limit"]))
    ).scalars().all()
    return make_page([PaymentOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.post("", response_model=PaymentOut, status_code=201, dependencies=[Depends(require_role([StaffRole.BURSAR, StaffRole.DIRECTOR, StaffRole.ADMIN]))])
async def record_payment(
    payload: PaymentCreate,
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    invoice = await db.get(Invoice, payload.invoice_id)
    if not invoice:
        raise HTTPException(404, detail={"detail": "Invoice not found", "code": "NOT_FOUND"})
    obj = Payment(**payload.model_dump(), recorded_by=user.id)
    db.add(obj)
    invoice.paid_amount = (invoice.paid_amount or Decimal("0")) + payload.amount
    if invoice.paid_amount >= invoice.amount:
        invoice.status = InvoiceStatus.PAID
    elif invoice.paid_amount > 0:
        invoice.status = InvoiceStatus.PARTIAL
    await db.commit()
    await db.refresh(obj)
    return PaymentOut.model_validate(obj)
