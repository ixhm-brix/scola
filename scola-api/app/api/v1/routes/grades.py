from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.grade import Grade
from app.models.staff import Staff, StaffRole
from app.schemas.common import Page, make_page
from app.schemas.grade import GradeCreate, GradeOut, GradeUpdate

router = APIRouter()


@router.get("", response_model=Page[GradeOut], dependencies=[Depends(get_current_user)])
async def list_grades(
    student_id: UUID | None = None,
    subject_id: UUID | None = None,
    term_id: UUID | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Grade)
    count = select(func.count(Grade.id))
    if student_id:
        stmt = stmt.where(Grade.student_id == student_id)
        count = count.where(Grade.student_id == student_id)
    if subject_id:
        stmt = stmt.where(Grade.subject_id == subject_id)
        count = count.where(Grade.subject_id == subject_id)
    if term_id:
        stmt = stmt.where(Grade.term_id == term_id)
        count = count.where(Grade.term_id == term_id)
    total = await db.scalar(count)
    rows = (await db.execute(stmt.offset(pg["offset"]).limit(pg["limit"]))).scalars().all()
    return make_page([GradeOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.post("", response_model=GradeOut, status_code=201, dependencies=[Depends(require_role([StaffRole.TEACHER, StaffRole.DOS, StaffRole.ADMIN]))])
async def create_grade(
    payload: GradeCreate,
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    obj = Grade(**payload.model_dump(), recorded_by=user.id)
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return GradeOut.model_validate(obj)


@router.patch("/{grade_id}", response_model=GradeOut, dependencies=[Depends(require_role([StaffRole.TEACHER, StaffRole.DOS, StaffRole.ADMIN]))])
async def update_grade(grade_id: UUID, payload: GradeUpdate, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Grade, grade_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return GradeOut.model_validate(obj)
