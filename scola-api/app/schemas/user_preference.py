import uuid
from app.schemas.common import ORMModel
from app.models.user_preference import ThemePref


class UserPreferenceBase(ORMModel):
    theme: ThemePref = ThemePref.LIGHT
    language: str = "en"
    email_notifications: bool = True
    sms_notifications: bool = True


class UserPreferenceUpdate(ORMModel):
    theme: ThemePref | None = None
    language: str | None = None
    email_notifications: bool | None = None
    sms_notifications: bool | None = None


class UserPreferenceOut(UserPreferenceBase):
    id: uuid.UUID
    staff_id: uuid.UUID
