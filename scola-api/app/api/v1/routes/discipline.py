from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user, pagination_params, require_role
from app.models.infraction import Infraction, InfractionSeverity, InfractionStatus
from app.models.staff import Staff, StaffRole
from app.schemas.common import Page, make_page
from app.schemas.infraction import InfractionCreate, InfractionOut, InfractionUpdate

router = APIRouter()


@router.get("", response_model=Page[InfractionOut], dependencies=[Depends(get_current_user)])
async def list_infractions(
    student_id: UUID | None = None,
    status_filter: InfractionStatus | None = None,
    severity: InfractionSeverity | None = None,
    pg: dict = Depends(pagination_params),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Infraction)
    count = select(func.count(Infraction.id))
    if student_id:
        stmt = stmt.where(Infraction.student_id == student_id)
        count = count.where(Infraction.student_id == student_id)
    if status_filter:
        stmt = stmt.where(Infraction.status == status_filter)
        count = count.where(Infraction.status == status_filter)
    if severity:
        stmt = stmt.where(Infraction.severity == severity)
        count = count.where(Infraction.severity == severity)
    total = await db.scalar(count)
    rows = (
        await db.execute(
            stmt.order_by(Infraction.date.desc()).offset(pg["offset"]).limit(pg["limit"])
        )
    ).scalars().all()
    return make_page(
        [InfractionOut.model_validate(r) for r in rows], total or 0, pg["page"], pg["limit"]
    )


@router.post(
    "",
    response_model=InfractionOut,
    status_code=201,
    dependencies=[
        Depends(
            require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.TEACHER, StaffRole.ADMIN])
        )
    ],
)
async def create_infraction(
    payload: InfractionCreate,
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    obj = Infraction(**payload.model_dump(), recorded_by=user.id)
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return InfractionOut.model_validate(obj)


@router.patch(
    "/{infraction_id}",
    response_model=InfractionOut,
    dependencies=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.ADMIN]))],
)
async def update_infraction(
    infraction_id: UUID, payload: InfractionUpdate, db: AsyncSession = Depends(get_db)
):
    obj = await db.get(Infraction, infraction_id)
    if not obj:
        raise HTTPException(404, detail={"detail": "Not found", "code": "NOT_FOUND"})
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(obj, k, v)
    if data.get("status") == InfractionStatus.RESOLVED and not obj.resolved_at:
        obj.resolved_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(obj)
    return InfractionOut.model_validate(obj)
