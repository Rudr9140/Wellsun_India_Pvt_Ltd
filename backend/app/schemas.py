from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TwoFAVerifyRequest(BaseModel):
    temp_token: str
    code: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    has_2fa: bool = False
    last_login_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str = Field(min_length=8)
    role: str = Field(pattern="^(super_admin|catalog_manager|sales_executive)$")


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = Field(default=None, pattern="^(super_admin|catalog_manager|sales_executive)$")
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=8)


# --- Master Data ---
class CategoryIn(BaseModel):
    name: str
    slug: str
    icon: Optional[str] = None
    description: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True


class CategoryOut(CategoryIn):
    id: int
    medicine_count: int = 0
    model_config = {"from_attributes": True}


class DosageFormIn(BaseModel):
    name: str
    slug: str
    icon: Optional[str] = None


class DosageFormOut(DosageFormIn):
    id: int
    model_config = {"from_attributes": True}


class PackagingTypeIn(BaseModel):
    name: str
    slug: str


class PackagingTypeOut(PackagingTypeIn):
    id: int
    model_config = {"from_attributes": True}


class SaltIn(BaseModel):
    name: str
    slug: str


class SaltOut(SaltIn):
    id: int
    model_config = {"from_attributes": True}


# --- Medicines ---
class CompositionRowIn(BaseModel):
    salt_id: Optional[int] = None
    salt_name: Optional[str] = None
    strength: float = Field(gt=0)
    unit: str = Field(pattern="^(mg|g|mcg|ml|IU|%|mg/ml|mg/5ml)$")
    sort_order: int = 0


class CompositionRowOut(BaseModel):
    id: str
    salt_id: int
    salt_name: str
    strength: float
    unit: str
    sort_order: int


class MedicineImageOut(BaseModel):
    id: str
    url_original: str
    url_webp_lg: str
    url_webp_md: str
    url_webp_sm: str
    alt_text: Optional[str] = None
    role: str
    is_primary: bool
    sort_order: int
    model_config = {"from_attributes": True}


class MedicineIn(BaseModel):
    brand_name: str = Field(min_length=2, max_length=200)
    slug: Optional[str] = None
    tagline: Optional[str] = None
    category_id: int
    dosage_form_id: int
    packaging_type_id: Optional[int] = None
    pack_size: str = Field(min_length=1)
    compositions: List[CompositionRowIn] = Field(min_length=1)
    key_properties: Optional[str] = None
    indications: Optional[str] = None
    mechanism_of_action: Optional[str] = None
    dosage_administration: Optional[str] = None
    side_effects: Optional[str] = None
    contraindications: Optional[str] = None
    storage_conditions: Optional[str] = None
    shelf_life_months: Optional[int] = None
    rx_schedule: str = Field(default="rx_schedule_h", pattern="^(rx_schedule_h|rx_other|otc|nutraceutical)$")
    hsn_code: Optional[str] = None
    mrp: Optional[float] = None
    show_mrp_public: bool = False
    is_featured: bool = False
    is_new_launch: bool = False
    regulatory_signoff: bool = False
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None


class MedicineCardOut(BaseModel):
    id: str
    brand_name: str
    slug: str
    tagline: Optional[str] = None
    category_id: int
    category_name: str
    category_slug: str
    dosage_form_id: int
    dosage_form_name: str
    packaging_type_name: Optional[str] = None
    pack_size: str
    composition_summary: str
    rx_schedule: str
    mrp: Optional[float] = None
    show_mrp_public: bool
    is_featured: bool
    is_new_launch: bool
    status: str
    avg_rating: float
    review_count: int
    primary_image: Optional[MedicineImageOut] = None
    updated_at: datetime


class MedicineDetailOut(MedicineCardOut):
    hsn_code: Optional[str] = None
    key_properties: Optional[str] = None
    indications: Optional[str] = None
    mechanism_of_action: Optional[str] = None
    dosage_administration: Optional[str] = None
    side_effects: Optional[str] = None
    contraindications: Optional[str] = None
    storage_conditions: Optional[str] = None
    shelf_life_months: Optional[int] = None
    regulatory_signoff: bool
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    published_at: Optional[datetime] = None
    compositions: List[CompositionRowOut] = []
    images: List[MedicineImageOut] = []


# --- Reviews ---
class ReviewCreatePublic(BaseModel):
    medicine_id: str
    reviewer_name: str = Field(min_length=2, max_length=120)
    reviewer_role: str = Field(pattern="^(doctor|chemist|distributor|customer)$")
    city: str = Field(min_length=2, max_length=100)
    license_ref: Optional[str] = None
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = None
    comment: str = Field(min_length=10, max_length=1500)
    honeypot: Optional[str] = None
    recaptcha_token: Optional[str] = None


class ReviewOut(BaseModel):
    id: str
    medicine_id: str
    medicine_brand: Optional[str] = None
    reviewer_name: str
    reviewer_role: str
    city: str
    license_ref: Optional[str] = None
    rating: int
    title: Optional[str] = None
    comment: str
    status: str
    verification: str
    rejection_reason: Optional[str] = None
    created_at: datetime


class ReviewModerateIn(BaseModel):
    verification: Optional[str] = Field(default="none", pattern="^(none|verified_doctor|verified_partner)$")
    rejection_reason: Optional[str] = None
    comment: Optional[str] = None
    title: Optional[str] = None


# --- Leads ---
class AgencyLeadIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    firm_name: str = Field(min_length=2, max_length=200)
    phone: str = Field(min_length=10, max_length=20)
    whatsapp: Optional[str] = None
    email: Optional[EmailStr] = None
    state: str
    district: str
    city: Optional[str] = None
    drug_license_status: str = Field(pattern="^(have|applied|none)$")
    drug_license_no: Optional[str] = None
    gst_status: str = Field(pattern="^(have|applied|none)$")
    gst_no: Optional[str] = None
    message: Optional[str] = None
    consent_given: bool
    page_url: Optional[str] = None
    honeypot: Optional[str] = None


class QuoteLeadIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    firm_name: Optional[str] = None
    phone: str = Field(min_length=10, max_length=20)
    email: Optional[EmailStr] = None
    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    medicine_id: Optional[str] = None
    message: Optional[str] = None
    consent_given: bool
    page_url: Optional[str] = None
    honeypot: Optional[str] = None


class RateListLeadIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    city: str = Field(min_length=2, max_length=80)
    phone: str = Field(min_length=10, max_length=20)
    firm_name: Optional[str] = None
    consent_given: bool
    honeypot: Optional[str] = None


class ContactLeadIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    phone: str = Field(min_length=10, max_length=20)
    email: Optional[EmailStr] = None
    city: Optional[str] = None
    message: str = Field(min_length=5, max_length=2000)
    consent_given: bool
    honeypot: Optional[str] = None


class LeadStatusUpdate(BaseModel):
    status: str = Field(pattern="^(new|contacted|samples_sent|agency_appointed|closed_won|closed_lost)$")


class LeadNoteIn(BaseModel):
    note: str = Field(min_length=1, max_length=2000)


class LeadAssignIn(BaseModel):
    assigned_to: Optional[str] = None


# --- Content & Settings ---
class BannerIn(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    image_desktop: str
    image_mobile: Optional[str] = None
    cta_label: Optional[str] = None
    cta_url: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True


class CertificationIn(BaseModel):
    name: str
    badge_url: Optional[str] = None
    certificate_file_url: Optional[str] = None
    valid_until: Optional[date] = None
    sort_order: int = 0
    is_active: bool = True


class SiteSettingsUpdate(BaseModel):
    settings: dict[str, Any]
