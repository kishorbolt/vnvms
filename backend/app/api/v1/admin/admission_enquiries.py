"""Protected administrator Admission Enquiry management endpoints."""

from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import db_session_dep, get_current_admin
from app.models.admin import Admin
from app.models.admission_enquiry import AdmissionEnquiryStatus
from app.schemas.admission_enquiry import (
    AdmissionEnquiryAdminResponse,
    AdmissionEnquiryUpdateRequest,
)
from app.schemas.common import MessageResponse, PaginatedResponse
from app.services.admission_enquiry_service import AdmissionEnquiryService

router = APIRouter(prefix="/admission-enquiries", tags=["Admin Admission Enquiries"])


@router.get(
    "",
    response_model=PaginatedResponse[AdmissionEnquiryAdminResponse],
    summary="List admission enquiries (Admin)",
)
def list_admission_enquiries(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    status: Optional[AdmissionEnquiryStatus] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = db_session_dep,
) -> PaginatedResponse[AdmissionEnquiryAdminResponse]:
    """List submitted parent admission enquiries for authenticated school administrators."""
    _ = current_admin
    service = AdmissionEnquiryService(db)
    return service.list_enquiries_admin(
        page=page,
        page_size=page_size,
        status=status,
        search=search,
    )


@router.patch(
    "/{enquiry_id}",
    response_model=AdmissionEnquiryAdminResponse,
    summary="Update admission enquiry status or follow-up notes",
)
def update_admission_enquiry(
    enquiry_id: uuid.UUID,
    payload: AdmissionEnquiryUpdateRequest,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = db_session_dep,
) -> AdmissionEnquiryAdminResponse:
    """Mark an enquiry as contacted/follow-up/closed or save administrative notes."""
    service = AdmissionEnquiryService(db)
    return service.update_enquiry_admin(
        enquiry_id=enquiry_id,
        payload=payload,
        admin=current_admin,
    )


@router.delete(
    "/{enquiry_id}",
    response_model=MessageResponse,
    summary="Delete an admission enquiry permanently",
)
def delete_admission_enquiry(
    enquiry_id: uuid.UUID,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = db_session_dep,
) -> MessageResponse:
    """Permanently delete an admission enquiry record."""
    _ = current_admin
    service = AdmissionEnquiryService(db)
    service.delete_enquiry_admin(enquiry_id)
    return MessageResponse(message="Admission enquiry deleted permanently")
