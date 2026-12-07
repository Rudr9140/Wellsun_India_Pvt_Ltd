from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, func

from ..database import get_db
from ..models import (
    Medicine, MedicineComposition, Category, DosageForm, PackagingType, Salt,
    Review, Lead, LeadStatusHistory, Document, DocumentDownload,
    Banner, Certification, SiteSetting
)
from ..schemas import (
    ReviewCreatePublic, AgencyLeadIn, QuoteLeadIn, RateListLeadIn, ContactLeadIn
)
from ..services import serialize_medicine_card, serialize_medicine_detail, verify_recaptcha, send_lead_notification
from ..security import sanitize_html

router = APIRouter(prefix="/public", tags=["Public"])


def _get_setting_val(db: Session, key: str, default):
    row = db.query(SiteSetting).filter(SiteSetting.key == key).first()
    return row.value if row else default


@router.get("/search/suggest")
def search_suggest(q: str = Query("", min_length=1, max_length=100), db: Session = Depends(get_db)):
    term = f"%{q.strip()}%"
    brands = (
        db.query(Medicine)
        .filter(
            Medicine.status == "published",
            Medicine.deleted_at.is_(None),
            or_(
                Medicine.brand_name.ilike(term),
                Medicine.composition_summary.ilike(term),
            ),
        )
        .limit(6)
        .all()
    )
    salts = db.query(Salt).filter(Salt.name.ilike(term)).limit(5).all()
    categories = db.query(Category).filter(Category.is_active == True, Category.name.ilike(term)).limit(4).all()

    return {
        "brands": [
            {
                "id": m.id,
                "brand_name": m.brand_name,
                "slug": m.slug,
                "composition_summary": m.composition_summary,
                "dosage_form": m.dosage_form.name if m.dosage_form else "",
            }
            for m in brands
        ],
        "salts": [{"id": s.id, "name": s.name, "slug": s.slug} for s in salts],
        "categories": [{"id": c.id, "name": c.name, "slug": c.slug} for c in categories],
    }


@router.get("/medicines")
def list_public_medicines(
    q: Optional[str] = None,
    category: Optional[str] = None,
    form: Optional[str] = None,
    packaging: Optional[str] = None,
    schedule: Optional[str] = None,
    salt: Optional[str] = None,
    new_launch: Optional[bool] = None,
    featured: Optional[bool] = None,
    sort: str = Query("featured", pattern="^(featured|newest|rating|name_asc|name_desc)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Medicine)
        .options(
            joinedload(Medicine.category),
            joinedload(Medicine.dosage_form),
            joinedload(Medicine.packaging_type),
            joinedload(Medicine.images),
        )
        .filter(Medicine.status == "published", Medicine.deleted_at.is_(None))
    )

    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Medicine.brand_name.ilike(term),
                Medicine.composition_summary.ilike(term),
                Medicine.indications.ilike(term),
                Medicine.tagline.ilike(term),
            )
        )
    if category:
        cat_slugs = [c.strip() for c in category.split(",") if c.strip()]
        query = query.join(Category).filter(Category.slug.in_(cat_slugs))
    if form:
        form_slugs = [f.strip() for f in form.split(",") if f.strip()]
        query = query.join(DosageForm).filter(DosageForm.slug.in_(form_slugs))
    if packaging:
        pack_slugs = [p.strip() for p in packaging.split(",") if p.strip()]
        query = query.join(PackagingType).filter(PackagingType.slug.in_(pack_slugs))
    if schedule:
        scheds = [s.strip() for s in schedule.split(",") if s.strip()]
        query = query.filter(Medicine.rx_schedule.in_(scheds))
    if salt:
        query = query.filter(Medicine.composition_summary.ilike(f"%{salt.strip()}%"))
    if new_launch is True:
        query = query.filter(Medicine.is_new_launch == True)
    if featured is True:
        query = query.filter(Medicine.is_featured == True)

    total = query.count()

    if sort == "newest":
        query = query.order_by(Medicine.is_new_launch.desc(), Medicine.published_at.desc(), Medicine.created_at.desc())
    elif sort == "rating":
        query = query.order_by(Medicine.avg_rating.desc(), Medicine.review_count.desc())
    elif sort == "name_asc":
        query = query.order_by(Medicine.brand_name.asc())
    elif sort == "name_desc":
        query = query.order_by(Medicine.brand_name.desc())
    else:
        query = query.order_by(Medicine.is_featured.desc(), Medicine.is_new_launch.desc(), Medicine.brand_name.asc())

    items = query.offset((page - 1) * limit).limit(limit).all()

    serialized = []
    for m in items:
        card = serialize_medicine_card(m)
        if not m.show_mrp_public:
            card["mrp"] = None
        serialized.append(card)

    return {
        "items": serialized,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


@router.get("/medicines/{slug}")
def get_public_medicine(slug: str, db: Session = Depends(get_db)):
    med = (
        db.query(Medicine)
        .options(
            joinedload(Medicine.category),
            joinedload(Medicine.dosage_form),
            joinedload(Medicine.packaging_type),
            joinedload(Medicine.compositions).joinedload(MedicineComposition.salt),
            joinedload(Medicine.images),
        )
        .filter(Medicine.slug == slug, Medicine.status == "published", Medicine.deleted_at.is_(None))
        .first()
    )
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")

    reviews = (
        db.query(Review)
        .filter(Review.medicine_id == med.id, Review.status == "approved")
        .order_by(Review.created_at.desc())
        .all()
    )

    related = (
        db.query(Medicine)
        .options(joinedload(Medicine.category), joinedload(Medicine.dosage_form), joinedload(Medicine.images))
        .filter(
            Medicine.category_id == med.category_id,
            Medicine.id != med.id,
            Medicine.status == "published",
            Medicine.deleted_at.is_(None),
        )
        .limit(4)
        .all()
    )

    detail = serialize_medicine_detail(med, include_hidden_mrp=False)
    detail["reviews"] = [
        {
            "id": r.id,
            "reviewer_name": r.reviewer_name,
            "reviewer_role": r.reviewer_role,
            "city": r.city,
            "rating": r.rating,
            "title": r.title,
            "comment": r.comment,
            "verification": r.verification,
            "created_at": r.created_at,
        }
        for r in reviews
    ]
    detail["related"] = [serialize_medicine_card(rm) for rm in related]
    return detail


@router.get("/categories")
def list_public_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).filter(Category.is_active == True).order_by(Category.sort_order.asc(), Category.name.asc()).all()
    counts = dict(
        db.query(Medicine.category_id, func.count(Medicine.id))
        .filter(Medicine.status == "published", Medicine.deleted_at.is_(None))
        .group_by(Medicine.category_id)
        .all()
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "icon": c.icon,
            "description": c.description,
            "sort_order": c.sort_order,
            "medicine_count": counts.get(c.id, 0),
        }
        for c in cats
    ]


@router.get("/dosage-forms")
def list_public_dosage_forms(db: Session = Depends(get_db)):
    forms = db.query(DosageForm).order_by(DosageForm.name.asc()).all()
    return [{"id": f.id, "name": f.name, "slug": f.slug, "icon": f.icon} for f in forms]


@router.get("/packaging-types")
def list_public_packaging_types(db: Session = Depends(get_db)):
    packs = db.query(PackagingType).order_by(PackagingType.name.asc()).all()
    return [{"id": p.id, "name": p.name, "slug": p.slug} for p in packs]


@router.get("/home")
def get_home_data(db: Session = Depends(get_db)):
    banners = db.query(Banner).filter(Banner.is_active == True).order_by(Banner.sort_order.asc()).all()
    certs = db.query(Certification).filter(Certification.is_active == True).order_by(Certification.sort_order.asc()).all()
    new_launches = (
        db.query(Medicine)
        .options(joinedload(Medicine.category), joinedload(Medicine.dosage_form), joinedload(Medicine.images))
        .filter(Medicine.status == "published", Medicine.is_new_launch == True, Medicine.deleted_at.is_(None))
        .order_by(Medicine.published_at.desc())
        .limit(8)
        .all()
    )
    featured = (
        db.query(Medicine)
        .options(joinedload(Medicine.category), joinedload(Medicine.dosage_form), joinedload(Medicine.images))
        .filter(Medicine.status == "published", Medicine.is_featured == True, Medicine.deleted_at.is_(None))
        .limit(8)
        .all()
    )
    live_count = db.query(func.count(Medicine.id)).filter(Medicine.status == "published", Medicine.deleted_at.is_(None)).scalar() or 0
    stats_setting = _get_setting_val(db, "public_stats", {"formulations": 250, "divisions": 12, "distributors": 40})
    if live_count > stats_setting.get("formulations", 0):
        stats_setting["formulations"] = live_count

    return {
        "banners": [
            {
                "id": b.id,
                "title": b.title,
                "subtitle": b.subtitle,
                "image_desktop": b.image_desktop,
                "image_mobile": b.image_mobile,
                "cta_label": b.cta_label,
                "cta_url": b.cta_url,
            }
            for b in banners
        ],
        "certifications": [
            {
                "id": c.id,
                "name": c.name,
                "badge_url": c.badge_url,
                "certificate_file_url": c.certificate_file_url,
                "valid_until": c.valid_until,
            }
            for c in certs
        ],
        "new_launches": [serialize_medicine_card(m) for m in new_launches],
        "featured": [serialize_medicine_card(m) for m in featured],
        "stats": {**stats_setting, "live_catalog_count": live_count},
    }


@router.get("/settings")
def get_public_settings(db: Session = Depends(get_db)):
    return {
        "whatsapp_number": _get_setting_val(db, "whatsapp_number", {"number": "919876543210"}),
        "disclaimer_text": _get_setting_val(
            db,
            "disclaimer_text",
            {"text": "Information provided is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only."},
        ),
        "adr_contact": _get_setting_val(
            db,
            "adr_contact",
            {"email": "pv@wellsun.in", "phone": "+91-11-4000-2200", "officer": "Dr. Ananya Sharma (Pharmacovigilance Officer)"},
        ),
        "footer_address": _get_setting_val(
            db,
            "footer_address",
            {"company": "Wellsun India Pvt. Ltd.", "address": "Plot 42, Pharma Industrial Estate, Phase-II, Baddi / New Delhi, India", "email": "info@wellsun.in", "phone": "+91-98765-43210"},
        ),
    }


@router.post("/reviews", status_code=201)
async def submit_review(payload: ReviewCreatePublic, request: Request, db: Session = Depends(get_db)):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")

    med = db.query(Medicine).filter(Medicine.id == payload.medicine_id, Medicine.status == "published").first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")

    score = await verify_recaptcha(payload.recaptcha_token, request.client.host if request.client else None)
    review = Review(
        medicine_id=med.id,
        reviewer_name=sanitize_html(payload.reviewer_name) or payload.reviewer_name,
        reviewer_role=payload.reviewer_role,
        city=sanitize_html(payload.city) or payload.city,
        license_ref=payload.license_ref,
        rating=payload.rating,
        title=sanitize_html(payload.title) if payload.title else None,
        comment=sanitize_html(payload.comment) or payload.comment,
        status="pending",
        verification="none",
        submitter_ip=request.client.host if request.client else None,
        recaptcha_score=score,
    )
    db.add(review)
    db.commit()
    return {"message": "Review submitted for verification. It will appear once approved by our team."}


def _create_lead(db: Session, source: str, **kwargs) -> Lead:
    lead = Lead(source=source, status="new", **kwargs)
    db.add(lead)
    db.flush()
    db.add(LeadStatusHistory(lead_id=lead.id, from_status=None, to_status="new"))
    db.commit()
    db.refresh(lead)
    notif = _get_setting_val(db, "notification_emails", {"emails": []})
    send_lead_notification(lead, notif.get("emails", []))
    return lead


@router.post("/leads/agency", status_code=201)
def submit_agency_lead(payload: AgencyLeadIn, db: Session = Depends(get_db)):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    if not payload.consent_given:
        raise HTTPException(status_code=400, detail="Consent is required")
    lead = _create_lead(
        db,
        source="agency_application",
        name=payload.name,
        firm_name=payload.firm_name,
        phone=payload.phone,
        whatsapp=payload.whatsapp or payload.phone,
        email=str(payload.email) if payload.email else None,
        state=payload.state,
        district=payload.district,
        city=payload.city,
        drug_license_status=payload.drug_license_status,
        drug_license_no=payload.drug_license_no,
        gst_status=payload.gst_status,
        gst_no=payload.gst_no,
        message=payload.message,
        page_url=payload.page_url,
        consent_given=payload.consent_given,
    )
    return {"id": lead.id, "message": "Agency application received! Our team will reach out shortly."}


@router.post("/leads/quote", status_code=201)
def submit_quote_lead(payload: QuoteLeadIn, db: Session = Depends(get_db)):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    if not payload.consent_given:
        raise HTTPException(status_code=400, detail="Consent is required")
    lead = _create_lead(
        db,
        source="product_quote",
        name=payload.name,
        firm_name=payload.firm_name,
        phone=payload.phone,
        email=str(payload.email) if payload.email else None,
        state=payload.state,
        district=payload.district,
        city=payload.city,
        medicine_id=payload.medicine_id,
        message=payload.message,
        page_url=payload.page_url,
        consent_given=payload.consent_given,
    )
    return {"id": lead.id, "message": "Quote / sample request submitted successfully."}


@router.post("/leads/rate-list", status_code=201)
def submit_rate_list_lead(payload: RateListLeadIn, db: Session = Depends(get_db)):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    if not payload.consent_given:
        raise HTTPException(status_code=400, detail="Consent is required")
    doc = db.query(Document).filter(Document.kind == "rate_list", Document.is_current == True).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Master Rate List PDF is not uploaded yet")

    lead = _create_lead(
        db,
        source="rate_list_download",
        name=payload.name,
        firm_name=payload.firm_name,
        city=payload.city,
        phone=payload.phone,
        consent_given=payload.consent_given,
    )
    db.add(DocumentDownload(document_id=doc.id, lead_id=lead.id))
    db.commit()
    return {
        "id": lead.id,
        "download_url": doc.file_url,
        "title": doc.title,
        "version_label": doc.version_label,
    }


@router.post("/leads/contact", status_code=201)
def submit_contact_lead(payload: ContactLeadIn, db: Session = Depends(get_db)):
    if payload.honeypot:
        raise HTTPException(status_code=400, detail="Invalid submission")
    if not payload.consent_given:
        raise HTTPException(status_code=400, detail="Consent is required")
    lead = _create_lead(
        db,
        source="contact_form",
        name=payload.name,
        phone=payload.phone,
        email=str(payload.email) if payload.email else None,
        city=payload.city,
        message=payload.message,
        consent_given=payload.consent_given,
    )
    return {"id": lead.id, "message": "Thank you for contacting Wellsun India. Our team will respond shortly."}
