import enum
import uuid
from datetime import date, datetime
from sqlalchemy import Date, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models._base import TimestampMixin


class InfractionCategory(str, enum.Enum):
    LATENESS = "LATENESS"
    UNIFORM = "UNIFORM"
    MISCONDUCT = "MISCONDUCT"
    FIGHTING = "FIGHTING"
    DAMAGE = "DAMAGE"
    ACADEMIC = "ACADEMIC"
    OTHER = "OTHER"


class InfractionSeverity(str, enum.Enum):
    MINOR = "MINOR"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"


class InfractionStatus(str, enum.Enum):
    OPEN = "OPEN"
    RESOLVED = "RESOLVED"
    DISMISSED = "DISMISSED"


class Infraction(Base, TimestampMixin):
    __tablename__ = "infractions"

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False
    )
    date: Mapped[date] = mapped_column(Date, nullable=False)
    category: Mapped[InfractionCategory] = mapped_column(
        SAEnum(InfractionCategory, name="infraction_category", native_enum=False, length=20),
        nullable=False,
    )
    severity: Mapped[InfractionSeverity] = mapped_column(
        SAEnum(InfractionSeverity, name="infraction_severity", native_enum=False, length=20),
        nullable=False,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[InfractionStatus] = mapped_column(
        SAEnum(InfractionStatus, name="infraction_status", native_enum=False, length=20),
        default=InfractionStatus.OPEN,
        nullable=False,
    )
    recorded_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("staff.id", ondelete="SET NULL")
    )
    resolution_notes: Mapped[str | None] = mapped_column(Text)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
