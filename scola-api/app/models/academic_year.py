import uuid
from sqlalchemy import String, Boolean, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models._base import TimestampMixin


class AcademicYear(Base, TimestampMixin):
    __tablename__ = "academic_years"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    label: Mapped[str] = mapped_column(String(20), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    school = relationship("School", back_populates="academic_years")
    terms = relationship("Term", back_populates="year", cascade="all, delete-orphan")
    classes = relationship("SchoolClass", back_populates="year", cascade="all, delete-orphan")
