from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import _decode_or_401, oauth2_scheme
from app.core.redis import redis_client
from app.core.security import decode_token
from app.models.guardian import Guardian
from app.models.school_class import SchoolClass
from app.models.staff import Staff
from app.models.student import Student
from app.schemas.auth import (
    ChildSummary,
    CurrentUser,
    LoginRequest,
    RefreshRequest,
    TokenPair,
)
from app.schemas.user_preference import UserPreferenceOut
from app.services import auth_service

router = APIRouter()


def _staff_to_current(user: Staff, preference=None) -> CurrentUser:
    return CurrentUser(
        id=user.id,
        email=user.email,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role.value,
        school_id=user.school_id,
        avatar_url=user.avatar_url,
        preferences=UserPreferenceOut.model_validate(preference) if preference else None,
    )


async def _parent_to_current(db: AsyncSession, parent: Guardian) -> CurrentUser:
    """Roll all Guardian rows sharing this parent's email into one CurrentUser
    with a `children` list summarising each linked student."""
    if not parent.email:
        children: list[ChildSummary] = []
    else:
        rows = (
            await db.execute(
                select(Guardian, Student, SchoolClass)
                .join(Student, Student.id == Guardian.student_id)
                .join(SchoolClass, SchoolClass.id == Student.class_id)
                .where(Guardian.email == parent.email)
                .order_by(Student.last_name)
            )
        ).all()
        children = [
            ChildSummary(
                id=stu.id,
                first_name=stu.first_name,
                last_name=stu.last_name,
                reg_number=stu.reg_number,
                class_id=stu.class_id,
                class_name=cls.name,
                relationship=g.relationship_type.value,
            )
            for (g, stu, cls) in rows
        ]
    return CurrentUser(
        id=parent.id,
        email=parent.email,
        first_name=parent.first_name,
        last_name=parent.last_name,
        role="PARENT",
        school_id=None,
        avatar_url=None,
        preferences=None,
        children=children,
    )


@router.post("/login", response_model=TokenPair)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenPair:
    result = await auth_service.authenticate(db, payload.email, payload.password)
    if not result:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid credentials", "code": "INVALID_CREDENTIALS"},
        )
    principal, scope = result
    access, refresh = await auth_service.issue_tokens(principal, scope)

    if scope == "staff":
        pref = await auth_service.get_or_create_preference(db, principal)  # type: ignore[arg-type]
        user = _staff_to_current(principal, pref)  # type: ignore[arg-type]
    else:
        user = await _parent_to_current(db, principal)  # type: ignore[arg-type]

    return TokenPair(access_token=access, refresh_token=refresh, user=user)


@router.post("/refresh", response_model=TokenPair)
async def refresh_tokens(
    payload: RefreshRequest, db: AsyncSession = Depends(get_db)
) -> TokenPair:
    result = await auth_service.rotate_refresh(payload.refresh_token)
    if not result:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Invalid refresh token", "code": "INVALID_REFRESH"},
        )
    access, refresh, sub, scope = result

    if scope == "staff":
        res = await db.execute(
            select(Staff).options(selectinload(Staff.preference)).where(Staff.id == UUID(sub))
        )
        staff = res.scalar_one_or_none()
        if not staff:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
            )
        user = _staff_to_current(staff, staff.preference)
    else:
        res = await db.execute(select(Guardian).where(Guardian.id == UUID(sub)))
        parent = res.scalar_one_or_none()
        if not parent:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                detail={"detail": "Parent not found", "code": "USER_NOT_FOUND"},
            )
        user = await _parent_to_current(db, parent)

    return TokenPair(access_token=access, refresh_token=refresh, user=user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(payload: RefreshRequest | None = None) -> None:
    if payload and payload.refresh_token:
        try:
            data = decode_token(payload.refresh_token)
            if data.get("type") == "refresh" and data.get("jti"):
                await redis_client.delete(f"refresh:{data['jti']}")
        except Exception:
            pass
    return None


@router.get("/me", response_model=CurrentUser)
async def me(
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    """Resolves either a staff or a parent session, depending on token scope."""
    payload = await _decode_or_401(token)
    scope = payload.get("scope", "staff")

    if scope == "staff":
        res = await db.execute(
            select(Staff)
            .options(selectinload(Staff.preference))
            .where(Staff.id == UUID(payload["sub"]))
        )
        staff = res.scalar_one_or_none()
        if not staff or not staff.is_active:
            raise HTTPException(
                status.HTTP_401_UNAUTHORIZED,
                detail={"detail": "User not found", "code": "USER_NOT_FOUND"},
            )
        pref = await auth_service.get_or_create_preference(db, staff)
        return _staff_to_current(staff, pref)

    res = await db.execute(select(Guardian).where(Guardian.id == UUID(payload["sub"])))
    parent = res.scalar_one_or_none()
    if not parent or not parent.is_active:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail={"detail": "Parent not found", "code": "USER_NOT_FOUND"},
        )
    return await _parent_to_current(db, parent)
