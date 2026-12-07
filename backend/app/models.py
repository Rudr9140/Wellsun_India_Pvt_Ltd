import uuid
from datetime import datetime, date
from typing import Optional, List
from sqlalchemy import (
    String, Text, Integer, Boolean, DateTime, Date, Numeric, ForeignKey,
    JSON, BigInteger, SmallInteger, CheckConstraint, Index
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from .database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)  # super_admin, catalog_manager, sales_executive
    totp_secret: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_login_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    refresh_hash: Mapped[str] = mapped_column(Text, nullable=False)
    ip: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    icon: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    medicines: Mapped[List["Medicine"]] = relationship("Medicine", back_populates="category")


class DosageForm(Base):
    __tablename__ = "dosage_forms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    icon: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    medicines: Mapped[List["Medicine"]] = relationship("Medicine", back_populates="dosage_form")


class PackagingType(Base):
    __tablename__ = "packaging_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)

    medicines: Mapped[List["Medicine"]] = relationship("Medicine", back_populates="packaging_type")


class Salt(Base):
    __tablename__ = "salts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)


class Medicine(Base):
    __tablename__ = "medicines"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    brand_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False, index=True)
    tagline: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    dosage_form_id: Mapped[int] = mapped_column(Integer, ForeignKey("dosage_forms.id"), nullable=False, index=True)
    packaging_type_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("packaging_types.id"), nullable=True)
    pack_size: Mapped[str] = mapped_column(String(120), nullable=False)
    composition_summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    key_properties: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    indications: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    mechanism_of_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    dosage_administration: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    side_effects: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    contraindications: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    storage_conditions: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    shelf_life_months: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    rx_schedule: Mapped[str] = mapped_column(String(32), nullable=False, default="rx_schedule_h")  # rx_schedule_h, rx_other, otc, nutraceutical
    hsn_code: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    mrp: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    show_mrp_public: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_new_launch: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    regulatory_signoff: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="draft", nullable=False, index=True)  # draft, published, unpublished, archived
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    avg_rating: Mapped[float] = mapped_column(Numeric(2, 1), default=0, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    seo_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    seo_description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    updated_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    category: Mapped["Category"] = relationship("Category", back_populates="medicines")
    dosage_form: Mapped["DosageForm"] = relationship("DosageForm", back_populates="medicines")
    packaging_type: Mapped[Optional["PackagingType"]] = relationship("PackagingType", back_populates="medicines")
    compositions: Mapped[List["MedicineComposition"]] = relationship(
        "MedicineComposition", back_populates="medicine", cascade="all, delete-orphan", order_by="MedicineComposition.sort_order"
    )
    images: Mapped[List["MedicineImage"]] = relationship(
        "MedicineImage", back_populates="medicine", cascade="all, delete-orphan", order_by="MedicineImage.sort_order"
    )
    reviews: Mapped[List["Review"]] = relationship(
        "Review", back_populates="medicine", cascade="all, delete-orphan"
    )


class MedicineComposition(Base):
    __tablename__ = "medicine_compositions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    medicine_id: Mapped[str] = mapped_column(String(36), ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    salt_id: Mapped[int] = mapped_column(Integer, ForeignKey("salts.id"), nullable=False, index=True)
    strength: Mapped[float] = mapped_column(Numeric(10, 3), nullable=False)
    unit: Mapped[str] = mapped_column(String(16), nullable=False)  # mg, g, mcg, ml, IU, %, mg/ml, mg/5ml
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    medicine: Mapped["Medicine"] = relationship("Medicine", back_populates="compositions")
    salt: Mapped["Salt"] = relationship("Salt")


class MedicineImage(Base):
    __tablename__ = "medicine_images"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    medicine_id: Mapped[str] = mapped_column(String(36), ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    url_original: Mapped[str] = mapped_column(Text, nullable=False)
    url_webp_lg: Mapped[str] = mapped_column(Text, nullable=False)
    url_webp_md: Mapped[str] = mapped_column(Text, nullable=False)
    url_webp_sm: Mapped[str] = mapped_column(Text, nullable=False)
    blur_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    alt_text: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    role: Mapped[str] = mapped_column(String(24), default="other", nullable=False)  # carton, strip_bottle, closeup, other
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    medicine: Mapped["Medicine"] = relationship("Medicine", back_populates="images")


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    medicine_id: Mapped[str] = mapped_column(String(36), ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    reviewer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    reviewer_role: Mapped[str] = mapped_column(String(24), nullable=False)  # doctor, chemist, distributor, customer
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    license_ref: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    rating: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False, index=True)  # pending, approved, rejected
    verification: Mapped[str] = mapped_column(String(32), default="none", nullable=False)  # none, verified_doctor, verified_partner
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    moderated_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    moderated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    submitter_ip: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    recaptcha_score: Mapped[Optional[float]] = mapped_column(Numeric(3, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    medicine: Mapped["Medicine"] = relationship("Medicine", back_populates="reviews")


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    source: Mapped[str] = mapped_column(String(32), nullable=False, index=True)  # agency_application, product_quote, rate_list_download, contact_form, whatsapp
    status: Mapped[str] = mapped_column(String(32), default="new", nullable=False, index=True)  # new, contacted, samples_sent, agency_appointed, closed_won, closed_lost
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    firm_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    phone: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    whatsapp: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String(80), nullable=True, index=True)
    district: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    drug_license_status: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    drug_license_no: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    gst_status: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    gst_no: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    medicine_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("medicines.id", ondelete="SET NULL"), nullable=True)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    page_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    utm: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    consent_given: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    medicine: Mapped[Optional["Medicine"]] = relationship("Medicine")
    notes: Mapped[List["LeadNote"]] = relationship("LeadNote", back_populates="lead", cascade="all, delete-orphan", order_by="LeadNote.created_at.desc()")
    history: Mapped[List["LeadStatusHistory"]] = relationship("LeadStatusHistory", back_populates="lead", cascade="all, delete-orphan", order_by="LeadStatusHistory.changed_at.desc()")


class LeadNote(Base):
    __tablename__ = "lead_notes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    lead_id: Mapped[str] = mapped_column(String(36), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    lead: Mapped["Lead"] = relationship("Lead", back_populates="notes")
    author: Mapped["User"] = relationship("User")


class LeadStatusHistory(Base):
    __tablename__ = "lead_status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    lead_id: Mapped[str] = mapped_column(String(36), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    changed_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    lead: Mapped["Lead"] = relationship("Lead", back_populates="history")


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    kind: Mapped[str] = mapped_column(String(32), nullable=False)  # rate_list, product_manual, certificate
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    file_url: Mapped[str] = mapped_column(Text, nullable=False)
    version_label: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    uploaded_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class DocumentDownload(Base):
    __tablename__ = "document_downloads"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    document_id: Mapped[str] = mapped_column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    lead_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    downloaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class Banner(Base):
    __tablename__ = "banners"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    subtitle: Mapped[Optional[str]] = mapped_column(String(400), nullable=True)
    image_desktop: Mapped[str] = mapped_column(Text, nullable=False)
    image_mobile: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cta_label: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    cta_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    starts_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    ends_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class Certification(Base):
    __tablename__ = "certifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    badge_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    certificate_file_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    valid_until: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SiteSetting(Base):
    __tablename__ = "site_settings"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON, nullable=False)
    updated_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class ImportJob(Base):
    __tablename__ = "import_jobs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=gen_uuid)
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    file_url: Mapped[str] = mapped_column(Text, nullable=False)
    mode: Mapped[str] = mapped_column(String(24), nullable=False)  # create_only, upsert
    status: Mapped[str] = mapped_column(String(24), default="validating", nullable=False)  # validating, validated, committing, completed, failed
    total_rows: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    ok_rows: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    error_rows: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    error_report_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    preview_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(64), nullable=False)
    entity_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    diff: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    ip: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user: Mapped[Optional["User"]] = relationship("User")
