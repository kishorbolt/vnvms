"""Pydantic schemas for Admission Enquiry public submission and admin management."""

from datetime import datetime
import re
from typing import Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.admission_enquiry import AdmissionEnquiryStatus

ALLOWED_ENQUIRY_CLASSES = (
    "LKG",
    "UKG",
    "Class I",
    "Class II",
    "Class III",
    "Class IV",
    "Class V",
    "Class VI",
    "Class VII",
    "Class VIII",
    "Class IX",
    "Class X",
    "Class XI",
    "Class XII",
)

_EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_DEFAULT_ACADEMIC_YEAR = "2027-2028"


def normalize_mobile_digits(raw_mobile: str) -> str:
    """Return canonical phone digits (last 10 digits for >=10-digit numbers)."""
    digits = re.sub(r"\D", "", raw_mobile or "")
    if len(digits) > 10:
        return digits[-10:]
    return digits


class AdmissionEnquiryCreateRequest(BaseModel):
    """Public payload submitted by parents from the Admission Enquiry modal."""

    parent_name: str = Field(min_length=2, max_length=150)
    mobile_number: str = Field(min_length=10, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    student_name: str = Field(min_length=2, max_length=150)
    seeking_class: str = Field(min_length=2, max_length=60)
    academic_year: str = Field(default=_DEFAULT_ACADEMIC_YEAR, min_length=4, max_length=20)
    message: Optional[str] = Field(default=None, max_length=1500)

    @field_validator("parent_name", "student_name", mode="before")
    @classmethod
    def clean_required_name(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Name must be text")
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters")
        return cleaned

    @field_validator("mobile_number", mode="before")
    @classmethod
    def validate_mobile(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Mobile number must be text")
        cleaned = value.strip()
        if not re.fullmatch(r"[\d\s+\-()]{10,20}", cleaned):
            raise ValueError("Enter a valid mobile number (10 to 15 digits)")
        digits = re.sub(r"\D", "", cleaned)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Enter a valid mobile number (10 to 15 digits)")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def validate_optional_email(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().lower()
        if not cleaned:
            return None
        if not _EMAIL_REGEX.match(cleaned):
            raise ValueError("Enter a valid email address")
        return cleaned

    @field_validator("seeking_class", mode="before")
    @classmethod
    def validate_seeking_class(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Class seeking admission is required")
        cleaned = " ".join(value.strip().split())
        if cleaned not in ALLOWED_ENQUIRY_CLASSES:
            raise ValueError("Please select a valid class from the list")
        return cleaned

    @field_validator("academic_year", mode="before")
    @classmethod
    def clean_academic_year(cls, value: Optional[str]) -> str:
        if not isinstance(value, str) or not value.strip():
            return _DEFAULT_ACADEMIC_YEAR
        return value.strip()

    @field_validator("message", mode="before")
    @classmethod
    def clean_optional_message(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class AdmissionEnquiryPublicCreateResponse(BaseModel):
    """Non-sensitive acknowledgement returned after submitting a public enquiry."""

    id: uuid.UUID
    academic_year: str
    submitted_at: datetime
    message: str


class AdmissionEnquiryAdminResponse(BaseModel):
    """Full enquiry representation visible only to authenticated administrators."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    parent_name: str
    mobile_number: str
    email: Optional[str] = None
    student_name: str
    seeking_class: str
    academic_year: str
    message: Optional[str] = None
    status: AdmissionEnquiryStatus
    admin_notes: Optional[str] = None
    contacted_at: Optional[datetime] = None
    updated_by_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime


class AdmissionEnquiryUpdateRequest(BaseModel):
    """Payload allowing administrators to update status or follow-up notes."""

    status: Optional[AdmissionEnquiryStatus] = None
    admin_notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("admin_notes", mode="before")
    @classmethod
    def clean_notes(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None
