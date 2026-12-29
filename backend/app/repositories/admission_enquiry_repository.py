"""Database repository for Admission Enquiry records."""

from datetime import datetime
from typing import List, Optional, Tuple
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.admission_enquiry import AdmissionEnquiry, AdmissionEnquiryStatus


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class AdmissionEnquiryRepository:
    """Data-access operations for admission_enquiries."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, enquiry_id: uuid.UUID) -> Optional[AdmissionEnquiry]:
        return self.db.scalar(
            select(AdmissionEnquiry).where(AdmissionEnquiry.id == enquiry_id)
        )

    def find_recent_duplicate(
        self,
        normalized_mobile: str,
        normalized_student_name: str,
        seeking_class: str,
        academic_year: str,
        since: datetime,
    ) -> Optional[AdmissionEnquiry]:
        stmt = (
            select(AdmissionEnquiry)
            .where(
                AdmissionEnquiry.normalized_mobile == normalized_mobile,
                AdmissionEnquiry.normalized_student_name == normalized_student_name,
                AdmissionEnquiry.seeking_class == seeking_class,
                AdmissionEnquiry.academic_year == academic_year,
                AdmissionEnquiry.created_at >= since,
            )
            .limit(1)
        )
        return self.db.scalar(stmt)

    def create(self, enquiry: AdmissionEnquiry) -> AdmissionEnquiry:
        self.db.add(enquiry)
        self.db.commit()
        self.db.refresh(enquiry)
        return enquiry

    def update(self, enquiry: AdmissionEnquiry) -> AdmissionEnquiry:
        self.db.add(enquiry)
        self.db.commit()
        self.db.refresh(enquiry)
        return enquiry

    def delete(self, enquiry: AdmissionEnquiry) -> None:
        self.db.delete(enquiry)
        self.db.commit()

    def list_admin(
        self,
        page: int = 1,
        page_size: int = 15,
        status: Optional[AdmissionEnquiryStatus] = None,
        search: Optional[str] = None,
    ) -> Tuple[List[AdmissionEnquiry], int]:
        filters = []
        if status is not None:
            filters.append(AdmissionEnquiry.status == status)
        if search and search.strip():
            term = f"%{_escape_like(search.strip())}%"
            filters.append(
                or_(
                    AdmissionEnquiry.parent_name.ilike(term, escape="\\"),
                    AdmissionEnquiry.student_name.ilike(term, escape="\\"),
                    AdmissionEnquiry.mobile_number.ilike(term, escape="\\"),
                    AdmissionEnquiry.email.ilike(term, escape="\\"),
                    AdmissionEnquiry.seeking_class.ilike(term, escape="\\"),
                )
            )

        stmt = (
            select(
                AdmissionEnquiry,
                func.count(AdmissionEnquiry.id).over().label("_total_count"),
            )
            .where(*filters)
            .order_by(AdmissionEnquiry.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        rows = self.db.execute(stmt).all()
        if rows:
            items = [row[0] for row in rows]
            total = int(rows[0][1] or 0)
            return items, total

        if page == 1:
            return [], 0

        count_stmt = select(func.count(AdmissionEnquiry.id)).where(*filters)
        total = int(self.db.scalar(count_stmt) or 0)
        return [], total
