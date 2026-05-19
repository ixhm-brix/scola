from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.school import School
from app.models.staff import StaffRole
from app.schemas.school import SchoolCreate, SchoolOut, SchoolUpdate

router = crud_router(
    model=School,
    out_schema=SchoolOut,
    create_schema=SchoolCreate,
    update_schema=SchoolUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.ADMIN]))],
)
