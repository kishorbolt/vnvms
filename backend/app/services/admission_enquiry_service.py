"""Business logic service for public admission enquiry capture and admin management."""

from datetime import timedelta
from typing import Optional
import uuid

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models.admin import Admin
from app.models.admission_enquiry import AdmissionEnquiry, AdmissionEnquiryStatus
from app.repositories.admission_enquiry_repository import AdmissionEnquiryRepository
from app.schemas.admission_enquiry import (
    AdmissionEnquiryAdminResponse,
    AdmissionEnquiryCreateRequest,
    AdmissionEnquiryPublicCreateResponse,
    AdmissionEnquiryUpdateRequest,
    normalize_mobile_digits,
)
from app.schemas.common import PaginatedResponse
from app.utils.datetime_utils import utc_now
from app.utils.pagination import build_pagination_meta

DUPLICATE_WINDOW_HOURS = 24


class AdmissionEnquiryService:
    """Handles validation, duplicate checks, storage, and admin workflows for enquiries."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = AdmissionEnquiryRepository(db)

    def submit_public_enquiry(
        self, payload: AdmissionEnquiryCreateRequest
    ) -> AdmissionEnquiryPublicCreateResponse:
        normalized_mobile = normalize_mobile_digits(payload.mobile_number)
        normalized_student_name = " ".join(payload.student_name.lower().split())
        since = utc_now() - timedelta(hours=DUPLICATE_WINDOW_HOURS)

        existing = self.repo.find_recent_duplicate(
            normalized_mobile=normalized_mobile,
            normalized_student_name=normalized_student_name,
            seeking_class=payload.seeking_class,
            academic_year=payload.academic_year,
            since=since,
        )
        if existing is not None:
            raise ConflictError(
                "An admission enquiry for this student and class has already been received recently."
            )

        enquiry = AdmissionEnquiry(
            parent_name=payload.parent_name,
            mobile_number=payload.mobile_number,
            normalized_mobile=normalized_mobile,
            email=payload.email,
            student_name=payload.student_name,
            normalized_student_name=normalized_student_name,
            seeking_class=payload.seeking_class,
            academic_year=payload.academic_year,
            message=payload.message,
            status=AdmissionEnquiryStatus.NEW,
        )
        created = self.repo.create(enquiry)
        return AdmissionEnquiryPublicCreateResponse(
            id=created.id,
            academic_year=created.academic_year,
            submitted_at=created.created_at,
            message="Thank You for Your Enquiry! Our school team has received your admission enquiry.",
        )

    def list_enquiries_admin(
        self,
        page: int = 1,
        page_size: int = 15,
        status: Optional[AdmissionEnquiryStatus] = None,
        search: Optional[str] = None,
    ) -> PaginatedResponse[AdmissionEnquiryAdminResponse]:
        items, total = self.repo.list_admin(
            page=page,
            page_size=page_size,
            status=status,
            search=search,
        )
        return PaginatedResponse[AdmissionEnquiryAdminResponse](
            items=[AdmissionEnquiryAdminResponse.model_validate(item) for item in items],
            meta=build_pagination_meta(page=page, page_size=page_size, total_items=total),
        )

    def update_enquiry_admin(
        self,
        enquiry_id: uuid.UUID,
        payload: AdmissionEnquiryUpdateRequest,
        admin: Admin,
    ) -> AdmissionEnquiryAdminResponse:
        enquiry = self.repo.get_by_id(enquiry_id)
        if not enquiry:
            raise NotFoundError("Admission enquiry not found")

        if payload.status is not None:
            enquiry.status = payload.status
            if payload.status == AdmissionEnquiryStatus.CONTACTED and enquiry.contacted_at is None:
                enquiry.contacted_at = utc_now()

        if "admin_notes" in payload.model_fields_set:
            enquiry.admin_notes = payload.admin_notes

        enquiry.updated_by_id = admin.id
        updated = self.repo.update(enquiry)
        return AdmissionEnquiryAdminResponse.model_validate(updated)

    def delete_enquiry_admin(self, enquiry_id: uuid.UUID) -> None:
        enquiry = self.repo.get_by_id(enquiry_id)
        if not enquiry:
            raise NotFoundError("Admission enquiry not found")
        self.repo.delete(enquiry)
