import enum
import uuid
from sqlalchemy import String, Boolean, ForeignKey, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models._base import TimestampMixin


class ThemePref(str, enum.Enum):
    LIGHT = "LIGHT"
    DARK = "DARK"  # slate-blue tones, surfaced as "Midnight" in the UI
    ONYX = "ONYX"  # true black, surfaced as "Onyx" in the UI
    SYSTEM = "SYSTEM"


class UserPreference(Base, TimestampMixin):
    __tablename__ = "user_preferences"

    staff_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("staff.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    # Using `native_enum=False` stores the value as VARCHAR so future theme
    # values don't require an `ALTER TYPE` migration.
    theme: Mapped[ThemePref] = mapped_column(
        SAEnum(ThemePref, name="theme_pref", native_enum=False, length=20),
        default=ThemePref.LIGHT,
        nullable=False,
    )
    language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    email_notifications: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sms_notifications: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    staff = relationship("Staff", back_populates="preference")
