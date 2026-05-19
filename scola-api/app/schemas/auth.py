import uuid
from pydantic import BaseModel, EmailStr

from app.schemas.user_preference import UserPreferenceOut


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class ChildSummary(BaseModel):
    id: uuid.UUID
    first_name: str
    last_name: str
    reg_number: str
    class_id: uuid.UUID
    class_name: str | None = None
    relationship: str  # FATHER | MOTHER | GUARDIAN


class CurrentUser(BaseModel):
    """
    Shared shape across staff and parents. `role` is "PARENT" for guardians,
    `school_id` and `preferences` are nullable to support parent sessions, and
    `children` is populated only for parents.
    """

    id: uuid.UUID
    email: EmailStr | None = None
    first_name: str
    last_name: str
    role: str
    school_id: uuid.UUID | None = None
    avatar_url: str | None = None
    preferences: UserPreferenceOut | None = None
    children: list[ChildSummary] | None = None


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: CurrentUser
