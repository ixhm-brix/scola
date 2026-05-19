from fastapi import Depends
from app.api.v1.routes._crud import crud_router
from app.core.dependencies import require_role, get_current_user
from app.models.guardian import Guardian
from app.models.staff import StaffRole
from app.schemas.guardian import GuardianCreate, GuardianOut, GuardianUpdate


def _pre_create(data: dict) -> dict:
    if "relationship_type" in data and "relationship" not in data:
        data["relationship"] = data.pop("relationship_type")
    return data


router = crud_router(
    model=Guardian,
    out_schema=GuardianOut,
    create_schema=GuardianCreate,
    update_schema=GuardianUpdate,
    deps_read=[Depends(get_current_user)],
    deps_write=[Depends(require_role([StaffRole.DIRECTOR, StaffRole.BURSAR, StaffRole.ADMIN]))],
    pre_create=_pre_create,
)
