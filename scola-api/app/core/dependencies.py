from typing import Sequence
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.redis import redis_client
from app.core.security import decode_token
from app.models.guardian import Guardian
from app.models.staff import Staff, StaffRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def _decode_or_401(token: str | None) -> dict:
    if not token:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Not authenticated", "code": "NOT_AUTHENTICATED"},
        )
    try:
        payload = decode_token(token)
    except JWTError:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid token", "code": "INVALID_TOKEN"},
        )
    if payload.get("type") != "access":
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid token type", "code": "INVALID_TOKEN"},
        )
    if not payload.get("sub") or not payload.get("jti"):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid token", "code": "INVALID_TOKEN"},
        )
    if await redis_client.get(f"blacklist:{payload['jti']}"):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Token revoked", "code": "TOKEN_REVOKED"},
        )
    return payload


async def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Staff:
    """Resolve the staff member behind a staff-scoped access token."""
    payload = await _decode_or_401(token)
    if payload.get("scope", "staff") != "staff":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail={"detail": "Staff session required", "code": "WRONG_SCOPE"},
        )
    result = await db.execute(
        select(Staff)
        .options(selectinload(Staff.preference))
        .where(Staff.id == UUID(payload["sub"]))
    )
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
        )
    return user


async def get_current_parent(
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Guardian:
    """Resolve a parent (Guardian) behind a parent-scoped access token."""
    payload = await _decode_or_401(token)
    if payload.get("scope") != "parent":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail={"detail": "Parent session required", "code": "WRONG_SCOPE"},
        )
    result = await db.execute(select(Guardian).where(Guardian.id == UUID(payload["sub"])))
    parent = result.scalar_one_or_none()
    if not parent or not parent.is_active:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Parent not found", "code": "USER_NOT_FOUND"},
        )
    return parent


def require_role(roles: Sequence[StaffRole | str]):
    role_values = {r.value if isinstance(r, StaffRole) else r for r in roles}

    async def _check(user: Staff = Depends(get_current_user)) -> Staff:
        if user.role.value not in role_values:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                detail={"detail": "Insufficient permissions", "code": "FORBIDDEN"},
            )
        return user

    return _check


def pagination_params(page: int = 1, limit: int = 20) -> dict:
    page = max(1, page)
    limit = max(1, min(200, limit))
    return {"page": page, "limit": limit, "offset": (page - 1) * limit}
