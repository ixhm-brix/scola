from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.term import Term
from app.models.staff import StaffRole
from app.schemas.term import TermCreate, TermOut, TermUpdate

router = crud_router(
    model=Term,
    out_schema=TermOut,
    create_schema=TermCreate,
    update_schema=TermUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.ADMIN]))],
)
