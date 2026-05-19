from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.staff import StaffRole
from app.models.student import Student
from app.schemas.common import Page, make_page
from app.schemas.student import StudentCreate, StudentOut, StudentUpdate

router = APIRouter()


@router.get("", response_model=Page[StudentOut], dependencies=[Depends(get_current_user)])
async def list_students(
    class_id: UUID | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Student)
    count = select(func.count(Student.id))
    if class_id:
        stmt = stmt.where(Student.class_id == class_id)
        count = count.where(Student.class_id == class_id)
    total = await db.scalar(count)
    rows = (
        await db.execute(stmt.order_by(Student.last_name).offset(pg["offset"]).limit(pg["limit"]))
    ).scalars().all()
    return make_page([StudentOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.get("/{student_id}", response_model=StudentOut, dependencies=[Depends(get_current_user)])
async def get_student(student_id: UUID, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Student, student_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    return StudentOut.model_validate(obj)


@router.post("", response_model=StudentOut, status_code=201, dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.BURSAR, StaffRole.ADMIN]))])
async def create_student(payload: StudentCreate, db: AsyncSession = Depends(get_db)):
    obj = Student(**payload.model_dump())
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return StudentOut.model_validate(obj)


@router.patch("/{student_id}", response_model=StudentOut, dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.BURSAR, StaffRole.ADMIN]))])
async def update_student(student_id: UUID, payload: StudentUpdate, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Student, student_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return StudentOut.model_validate(obj)


@router.delete("/{student_id}", status_code=204, dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.ADMIN]))])
async def delete_student(student_id: UUID, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Student, student_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    obj.is_active = False
    await db.commit()
    return None
