from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.staff import Staff
from app.schemas.user_preference import UserPreferenceOut, UserPreferenceUpdate
from app.services.auth_service import get_or_create_preference

router = APIRouter()


@router.get("/preferences", response_model=UserPreferenceOut)
async def get_preferences(
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserPreferenceOut:
    pref = await get_or_create_preference(db, user)
    return UserPreferenceOut.model_validate(pref)


@router.patch("/preferences", response_model=UserPreferenceOut)
async def update_preferences(
    payload: UserPreferenceUpdate,
    user: Staff = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserPreferenceOut:
    pref = await get_or_create_preference(db, user)
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(pref, k, v)
    await db.commit()
    await db.refresh(pref)
    return UserPreferenceOut.model_validate(pref)
