from typing import Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.redis import redis_client
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models.guardian import Guardian
from app.models.staff import Staff
from app.models.user_preference import UserPreference

Scope = Literal["staff", "parent"]
Principal = Staff | Guardian


async def authenticate(
    db: AsyncSession, email: str, password: str
) -> tuple[Principal, Scope] | None:
    """Try Staff first, fall back to Guardian (parent portal)."""
    staff_res = await db.execute(
        select(Staff).options(selectinload(Staff.preference)).where(Staff.email == email)
    )
    staff = staff_res.scalar_one_or_none()
    if staff and staff.is_active and verify_password(password, staff.hashed_password):
        return staff, "staff"

    parent_res = await db.execute(
        select(Guardian).where(Guardian.email == email)
    )
    # Multiple Guardian rows can share an email (one parent → many children).
    # Pick the first one that has credentials set.
    for guardian in parent_res.scalars().all():
        if (
            guardian.is_active
            and guardian.hashed_password
            and verify_password(password, guardian.hashed_password)
        ):
            return guardian, "parent"

    return None


async def issue_tokens(principal: Principal, scope: Scope) -> tuple[str, str]:
    access_token, _ = create_access_token(str(principal.id), scope)
    refresh_token, refresh_jti = create_refresh_token(str(principal.id), scope)
    await redis_client.setex(
        f"refresh:{refresh_jti}",
        settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        f"{scope}:{principal.id}",
    )
    return access_token, refresh_token


async def rotate_refresh(refresh_token: str) -> tuple[str, str, str, Scope] | None:
    try:
        payload = decode_token(refresh_token)
    except Exception:
        return None
    if payload.get("type") != "refresh":
        return None
    jti = payload.get("jti")
    sub = payload.get("sub")
    scope: Scope = payload.get("scope", "staff")
    if not jti or not sub:
        return None
    stored = await redis_client.get(f"refresh:{jti}")
    if stored != f"{scope}:{sub}":
        return None
    await redis_client.delete(f"refresh:{jti}")
    new_access, _ = create_access_token(sub, scope)
    new_refresh, new_jti = create_refresh_token(sub, scope)
    await redis_client.setex(
        f"refresh:{new_jti}",
        settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        f"{scope}:{sub}",
    )
    return new_access, new_refresh, sub, scope


async def revoke_access(jti: str, exp_seconds: int = 60 * 60 * 8) -> None:
    await redis_client.setex(f"blacklist:{jti}", exp_seconds, "1")


async def get_or_create_preference(db: AsyncSession, user: Staff) -> UserPreference:
    if user.preference:
        return user.preference
    pref = UserPreference(staff_id=user.id)
    db.add(pref)
    await db.commit()
    await db.refresh(pref)
    return pref
