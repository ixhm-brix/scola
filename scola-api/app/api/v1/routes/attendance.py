from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.attendance import Attendance
from app.models.staff import Staff, StaffRole
from app.schemas.attendance import AttendanceCreate, AttendanceOut, AttendanceUpdate
from app.schemas.common import Page, make_page

router = APIRouter()


@router.get("", response_model=Page[AttendanceOut], dependencies=[Depends(get_current_user)])
async def list_attendance(
    student_id: UUID | None = None,
    subject_id: UUID | None = None,
    on_date: date | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Attendance)
    count = select(func.count(Attendance.id))
    if student_id:
        stmt = stmt.where(Attendance.student_id == student_id)
        count = count.where(Attendance.student_id == student_id)
    if subject_id:
        stmt = stmt.where(Attendance.subject_id == subject_id)
        count = count.where(Attendance.subject_id == subject_id)
    if on_date:
        stmt = stmt.where(Attendance.date == on_date)
        count = count.where(Attendance.date == on_date)
    total = await db.scalar(count)
    rows = (
        await db.execute(stmt.order_by(Attendance.date.desc()).offset(pg["offset"]).limit(pg["limit"]))
    ).scalars().all()
    return make_page([AttendanceOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.post("", response_model=AttendanceOut, status_code=201, dependencies=[Depends(require_role([StaffRole.TEACHER, StaffRole.DOS, StaffRole.ADMIN]))])
async def create_attendance(
    payload: AttendanceCreate,
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    obj = Attendance(**payload.model_dump(), recorded_by=user.id)
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return AttendanceOut.model_validate(obj)


@router.patch("/{attendance_id}", response_model=AttendanceOut, dependencies=[Depends(require_role([StaffRole.TEACHER, StaffRole.DOS, StaffRole.ADMIN]))])
async def update_attendance(attendance_id: UUID, payload: AttendanceUpdate, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Attendance, attendance_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return AttendanceOut.model_validate(obj)
