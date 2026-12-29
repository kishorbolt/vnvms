"""Admission Enquiry ORM model."""

from datetime import datetime
import enum
from typing import Optional
import uuid

from sqlalchemy import DateTime, Enum, ForeignKey, Index, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class AdmissionEnquiryStatus(str, enum.Enum):
    """Workflow status of a parent admission enquiry."""

    NEW = "NEW"
    CONTACTED = "CONTACTED"
    FOLLOW_UP = "FOLLOW_UP"
    CLOSED = "CLOSED"


class AdmissionEnquiry(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Parent admission enquiry submitted from the public website."""

    __tablename__ = "admission_enquiries"
    __table_args__ = (
        Index("ix_admission_enquiries_status_created", "status", "created_at"),
        Index(
            "ix_admission_enquiries_dup_lookup",
            "normalized_mobile",
            "normalized_student_name",
            "seeking_class",
            "academic_year",
            "created_at",
        ),
    )

    parent_name: Mapped[str] = mapped_column(String(150), nullable=False)
    mobile_number: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    normalized_mobile: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    student_name: Mapped[str] = mapped_column(String(150), nullable=False)
    normalized_student_name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    seeking_class: Mapped[str] = mapped_column(String(60), nullable=False)
    academic_year: Mapped[str] = mapped_column(String(20), nullable=False, default="2027-2028")
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    status: Mapped[AdmissionEnquiryStatus] = mapped_column(
        Enum(AdmissionEnquiryStatus, name="admission_enquiry_status_enum"),
        default=AdmissionEnquiryStatus.NEW,
        nullable=False,
        index=True,
    )
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    contacted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("admins.id", ondelete="SET NULL"),
        nullable=True,
    )
