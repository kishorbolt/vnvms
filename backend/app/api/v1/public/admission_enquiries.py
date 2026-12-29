"""Public Admission Enquiry submission endpoint with server-side validation and rate limiting."""

from fastapi import APIRouter, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import db_session_dep
from app.core.config import get_settings
from app.core.rate_limiter import admission_enquiry_rate_limiter
from app.schemas.admission_enquiry import (
    AdmissionEnquiryCreateRequest,
    AdmissionEnquiryPublicCreateResponse,
)
from app.services.admission_enquiry_service import AdmissionEnquiryService

router = APIRouter(prefix="/admission-enquiries", tags=["Public Admission Enquiries"])


def _client_key(request: Request) -> str:
    """Return trusted client IP without trusting spoofable X-Forwarded-For from direct clients."""
    peer_ip = request.client.host if request.client else "unknown"
    trusted_proxies = {ip.strip() for ip in get_settings().TRUSTED_PROXY_IPS if ip.strip()}
    if peer_ip in trusted_proxies:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return peer_ip


@router.post(
    "",
    response_model=AdmissionEnquiryPublicCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a school admission enquiry",
)
def submit_admission_enquiry(
    payload: AdmissionEnquiryCreateRequest,
    request: Request,
    db: Session = db_session_dep,
) -> AdmissionEnquiryPublicCreateResponse:
    """Validate and permanently store a parent's admission enquiry in PostgreSQL."""
    client_ip = _client_key(request)
    allowed, retry_after = admission_enquiry_rate_limiter.check_and_record(f"enquiry:{client_ip}")
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many enquiry submissions. Please wait a few minutes before trying again.",
            headers={"Retry-After": str(retry_after)},
        )

    service = AdmissionEnquiryService(db)
    return service.submit_public_enquiry(payload)
