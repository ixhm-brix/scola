from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.subject import Subject
from app.models.staff import StaffRole
from app.schemas.subject import SubjectCreate, SubjectOut, SubjectUpdate

router = crud_router(
    model=Subject,
    out_schema=SubjectOut,
    create_schema=SubjectCreate,
    update_schema=SubjectUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.ADMIN]))],
)
