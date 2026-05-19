import enum
import uuid
from sqlalchemy import String, Boolean, ForeignKey, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models._base import TimestampMixin


class StaffRole(str, enum.Enum):
    DIRECTOR = "DIRECTOR"
    DOS = "DOS"
    BURSAR = "BURSAR"
    TEACHER = "TEACHER"
    SECRETARY = "SECRETARY"
    ADMIN = "ADMIN"


class Staff(Base, TimestampMixin):
    __tablename__ = "staff"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(50))
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    # `native_enum=False` means VARCHAR + CHECK constraint, so adding a new
    # StaffRole value just requires re-seeding — no `ALTER TYPE` migration.
    role: Mapped[StaffRole] = mapped_column(
        SAEnum(StaffRole, name="staff_role", native_enum=False, length=20),
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500))

    school = relationship("School", back_populates="staff")
    preference = relationship("UserPreference", back_populates="staff", uselist=False, cascade="all, delete-orphan")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"
