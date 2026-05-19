from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.core.security import hash_password
from app.models.staff import Staff, StaffRole
from app.schemas.common import Page, make_page
from app.schemas.staff import StaffCreate, StaffOut, StaffUpdate

router = APIRouter()


@router.get("", response_model=Page[StaffOut], dependencies=[Depends(get_current_user)])
async def list_staff(
    role: StaffRole | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Staff)
    count_stmt = select(func.count(Staff.id))
    if role:
        stmt = stmt.where(Staff.role == role)
        count_stmt = count_stmt.where(Staff.role == role)
    total = await db.scalar(count_stmt)
    rows = (
        await db.execute(stmt.order_by(Staff.created_at.desc()).offset(pg["offset"]).limit(pg["limit"]))
    ).scalars().all()
    return make_page([StaffOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"])


@router.get("/{staff_id}", response_model=StaffOut, dependencies=[Depends(get_current_user)])
async def get_staff(staff_id: UUID, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Staff, staff_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    return StaffOut.model_validate(obj)


@router.post(
    "",
    response_model=StaffOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.ADMIN]))],
)
async def create_staff(payload: StaffCreate, db: AsyncSession = Depends(get_db)):
    data = payload.model_dump()
    password = data.pop("password")
    obj = Staff(**data, hashed_password=hash_password(password))
    db.add(obj)
    try:
        await db.commit()
    except Exception:
        await db.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            detail={"detail": "Email already exists", "code": "EMAIL_TAKEN"},
        )
    await db.refresh(obj)
    return StaffOut.model_validate(obj)


@router.patch(
    "/{staff_id}",
    response_model=StaffOut,
    dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.ADMIN]))],
)
async def update_staff(staff_id: UUID, payload: StaffUpdate, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Staff, staff_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(obj, k, v)
    await db.commit()
    await db.refresh(obj)
    return StaffOut.model_validate(obj)


@router.delete(
    "/{staff_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.ADMIN]))],
)
async def delete_staff(staff_id: UUID, db: AsyncSession = Depends(get_db)):
    obj = await db.get(Staff, staff_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    obj.is_active = False
    await db.commit()
    return None
