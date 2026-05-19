from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.models.staff import Staff
from app.schemas.staff import StaffOut

router = APIRouter()


@router.get("/me", response_model=StaffOut)
async def my_profile(user: Staff = Depends(get_current_user)) -> StaffOut:
    return StaffOut.model_validate(user)
