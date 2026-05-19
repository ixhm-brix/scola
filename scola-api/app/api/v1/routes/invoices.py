from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.invoice import Invoice, InvoiceStatus
from app.models.staff import StaffRole
from app.schemas.common import Page, make_page
from app.schemas.invoice import InvoiceCreate, InvoiceOut, InvoiceUpdate

router = APIRouter()


@router.get("", response_model=Page[InvoiceOut], dependencies=[Depends(get_current_user)])
async def list_invoices(
    student_id: UUID | None = None,
    status_filter: InvoiceStatus | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Invoice)
    count = select(func.count(Invoice.id))
    if student_id:
        stmt = stmt.where(Invoice.student_id == student_id)
        count = count.where(Invoice.student_id == student_id)
    if status_filter:
        stmt = stmt.where(Invoice.status == status_filter)
        count = count.where(Invoice.status == status_filter)
    total = await db.scalar(count)
    rows = (
        await db.execute(stmt.order_by(Invoice.due_date.desc()).offset(pg["offset"]).limit(pg["limit"]))
    ).scalars().all()
    return make_page([InvoiceOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.post("", response_model=InvoiceOut, status_code=201, dependencies=[Depends(require_role([StaffRole.BURSAR, StaffRole.DIRECTOR, StaffRole.ADMIN]))])
async def create_invoice(payload: InvoiceCreate, db: AsyncSession = Depends(get_db)):
    obj = Invoice(**payload.model_dump())
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return InvoiceOut.model_validate(obj)


@router.patch("/{invoice_id}", response_model=InvoiceOut, dependencies=[Depends(require_role([StaffRole.BURSAR, StaffRole.DIRECTOR, StaffRole.ADMIN]))])
async def update_invoice(invoice_id: UUID, payload: InvoiceUpdate, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Invoice, invoice_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return InvoiceOut.model_validate(obj)
