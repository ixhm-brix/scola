from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.school_class import SchoolClass
from app.models.staff import StaffRole
from app.schemas.school_class import SchoolClassCreate, SchoolClassOut, SchoolClassUpdate

router = crud_router(
    model=SchoolClass,
    out_schema=SchoolClassOut,
    create_schema=SchoolClassCreate,
    update_schema=SchoolClassUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.ADMIN]))],
)
