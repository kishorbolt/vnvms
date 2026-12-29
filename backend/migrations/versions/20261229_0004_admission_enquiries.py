"""Add admission_enquiries table for website enquiry capture and admin follow-up.

Revision ID: 0004_admission_enquiries
Revises: 0003_admin_token_version
Create Date: 2026-12-29
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0004_admission_enquiries"
down_revision: Union[str, None] = "0003_admin_token_version"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "admission_enquiries",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("parent_name", sa.String(length=150), nullable=False),
        sa.Column("mobile_number", sa.String(length=20), nullable=False),
        sa.Column("normalized_mobile", sa.String(length=20), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=True),
        sa.Column("student_name", sa.String(length=150), nullable=False),
        sa.Column("normalized_student_name", sa.String(length=150), nullable=False),
        sa.Column("seeking_class", sa.String(length=60), nullable=False),
        sa.Column(
            "academic_year",
            sa.String(length=20),
            nullable=False,
            server_default="2027-2028",
        ),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column(
            "status",
            sa.Enum(
                "NEW",
                "CONTACTED",
                "FOLLOW_UP",
                "CLOSED",
                name="admission_enquiry_status_enum",
            ),
            nullable=False,
            server_default="NEW",
        ),
        sa.Column("admin_notes", sa.Text(), nullable=True),
        sa.Column("contacted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_by_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.ForeignKeyConstraint(["updated_by_id"], ["admins.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_admission_enquiries_mobile_number",
        "admission_enquiries",
        ["mobile_number"],
        unique=False,
    )
    op.create_index(
        "ix_admission_enquiries_normalized_mobile",
        "admission_enquiries",
        ["normalized_mobile"],
        unique=False,
    )
    op.create_index(
        "ix_admission_enquiries_normalized_student_name",
        "admission_enquiries",
        ["normalized_student_name"],
        unique=False,
    )
    op.create_index(
        "ix_admission_enquiries_status",
        "admission_enquiries",
        ["status"],
        unique=False,
    )
    op.create_index(
        "ix_admission_enquiries_status_created",
        "admission_enquiries",
        ["status", "created_at"],
        unique=False,
    )
    op.create_index(
        "ix_admission_enquiries_dup_lookup",
        "admission_enquiries",
        [
            "normalized_mobile",
            "normalized_student_name",
            "seeking_class",
            "academic_year",
            "created_at",
        ],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_admission_enquiries_dup_lookup", table_name="admission_enquiries")
    op.drop_index("ix_admission_enquiries_status_created", table_name="admission_enquiries")
    op.drop_index("ix_admission_enquiries_status", table_name="admission_enquiries")
    op.drop_index(
        "ix_admission_enquiries_normalized_student_name",
        table_name="admission_enquiries",
    )
    op.drop_index("ix_admission_enquiries_normalized_mobile", table_name="admission_enquiries")
    op.drop_index("ix_admission_enquiries_mobile_number", table_name="admission_enquiries")
    op.drop_table("admission_enquiries")
    sa.Enum(name="admission_enquiry_status_enum").drop(op.get_bind(), checkfirst=True)
