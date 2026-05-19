from datetime import date
from decimal import Decimal
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.invoice import Invoice, InvoiceStatus
from app.models.payment import Payment
from app.models.student import Student
from app.models.staff import Staff
from app.models.school_class import SchoolClass
from app.models.grade import Grade
from app.models.attendance import Attendance, AttendanceStatus


async def collection_rate(db: AsyncSession) -> float:
    total = await db.scalar(select(func.coalesce(func.sum(Invoice.amount), 0)))
    paid = await db.scalar(select(func.coalesce(func.sum(Invoice.paid_amount), 0)))
    total = Decimal(total or 0)
    paid = Decimal(paid or 0)
    if total == 0:
        return 0.0
    return float(paid / total * 100)


async def fee_collection_by_class(db: AsyncSession) -> list[dict]:
    stmt = (
        select(SchoolClass.name, func.coalesce(func.sum(Invoice.amount), 0), func.coalesce(func.sum(Invoice.paid_amount), 0))
        .join(Student, Student.class_id == SchoolClass.id)
        .join(Invoice, Invoice.student_id == Student.id, isouter=True)
        .group_by(SchoolClass.id, SchoolClass.name)
        .order_by(SchoolClass.name)
    )
    rows = (await db.execute(stmt)).all()
    return [
        {"class_name": r[0], "invoiced": float(r[1] or 0), "collected": float(r[2] or 0)}
        for r in rows
    ]


async def director_overview(db: AsyncSession) -> dict:
    students = await db.scalar(select(func.count(Student.id)).where(Student.is_active.is_(True)))
    staff = await db.scalar(select(func.count(Staff.id)).where(Staff.is_active.is_(True)))
    classes = await db.scalar(select(func.count(SchoolClass.id)))
    rate = await collection_rate(db)
    return {
        "total_students": students or 0,
        "total_staff": staff or 0,
        "collection_rate": round(rate, 1),
        "active_classes": classes or 0,
    }


async def bursar_overview(db: AsyncSession) -> dict:
    enrolled = await db.scalar(select(func.count(Student.id)).where(Student.is_active.is_(True)))
    invoices = await db.scalar(select(func.count(Invoice.id)))
    collected = await db.scalar(select(func.coalesce(func.sum(Payment.amount), 0)))
    defaulters = await db.scalar(
        select(func.count(Invoice.id)).where(Invoice.status == InvoiceStatus.OVERDUE)
    )
    return {
        "enrolled_students": enrolled or 0,
        "invoices_issued": invoices or 0,
        "collected": float(collected or 0),
        "defaulters_count": defaulters or 0,
    }
