"""
Parent portal endpoints. Every route here requires a parent-scoped token and
only returns data tied to the parent's own children. We intentionally narrow
each query by the linked-student-ids set so a parent cannot fish for anyone
else's records.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_parent
from app.models.guardian import Guardian
from app.schemas.attendance import AttendanceOut
from app.schemas.grade import GradeOut
from app.schemas.invoice import InvoiceOut
from app.schemas.student import StudentOut

router = APIRouter()


async def _student_ids_for_parent(db: AsyncSession, parent: Guardian) -> set[UUID]:
    """All students this parent is linked to (matched by email across rows)."""
    if not parent.email:
        return {parent.student_id}
    rows = (
        await db.execute(
            select(Guardian.student_id).where(Guardian.email == parent.email)
        )
    ).scalars().all()
    return set(rows) | {parent.student_id}


async def _own_or_404(parent: Guardian, db: AsyncSession, student_id: UUID) -> None:
    ids = await _student_ids_for_parent(db, parent)
    if student_id not in ids:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            detail={"detail": "Not your child", "code": "NOT_FOUND"},
        )


@router.get("/children", response_model=list[StudentOut])
async def children(
    parent: Guardian = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
):
    from app.models.student import Student

    ids = await _student_ids_for_parent(db, parent)
    if not ids:
        return []
    rows = (
        await db.execute(select(Student).where(Student.id.in_(ids)).order_by(Student.last_name))
    ).scalars().all()
    return [StudentOut.model_validate(r) for r in rows]


@router.get("/children/{student_id}/grades", response_model=list[GradeOut])
async def child_grades(
    student_id: UUID,
    parent: Guardian = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
):
    from app.models.grade import Grade

    await _own_or_404(parent, db, student_id)
    rows = (
        await db.execute(select(Grade).where(Grade.student_id == student_id))
    ).scalars().all()
    return [GradeOut.model_validate(r) for r in rows]


@router.get("/children/{student_id}/attendance", response_model=list[AttendanceOut])
async def child_attendance(
    student_id: UUID,
    parent: Guardian = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
):
    from app.models.attendance import Attendance

    await _own_or_404(parent, db, student_id)
    rows = (
        await db.execute(
            select(Attendance)
            .where(Attendance.student_id == student_id)
            .order_by(Attendance.date.desc())
        )
    ).scalars().all()
    return [AttendanceOut.model_validate(r) for r in rows]


@router.get("/children/{student_id}/invoices", response_model=list[InvoiceOut])
async def child_invoices(
    student_id: UUID,
    parent: Guardian = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
):
    from app.models.invoice import Invoice

    await _own_or_404(parent, db, student_id)
    rows = (
        await db.execute(
            select(Invoice).where(Invoice.student_id == student_id).order_by(Invoice.due_date.desc())
        )
    ).scalars().all()
    return [InvoiceOut.model_validate(r) for r in rows]


@router.get("/invoices", response_model=list[InvoiceOut])
async def all_invoices(
    parent: Guardian = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
):
    """Aggregate of every invoice across the parent's children — used by the Fees page."""
    from app.models.invoice import Invoice

    ids = await _student_ids_for_parent(db, parent)
    if not ids:
        return []
    rows = (
        await db.execute(
            select(Invoice)
            .where(Invoice.student_id.in_(ids))
            .order_by(Invoice.due_date.desc())
        )
    ).scalars().all()
    return [InvoiceOut.model_validate(r) for r in rows]
