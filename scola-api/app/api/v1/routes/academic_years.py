from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.academic_year import AcademicYear
from app.models.staff import StaffRole
from app.schemas.academic_year import AcademicYearCreate, AcademicYearOut, AcademicYearUpdate

router = crud_router(
    model=AcademicYear,
    out_schema=AcademicYearOut,
    create_schema=AcademicYearCreate,
    update_schema=AcademicYearUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.DOS, StaffRole.ADMIN]))],
)
