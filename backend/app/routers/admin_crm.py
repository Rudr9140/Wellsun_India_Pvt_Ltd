import csv
import io
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_

from ..database import get_db
from ..models import (
    User, Review, Lead, LeadNote, LeadStatusHistory,
    Banner, Certification, Document, SiteSetting, AuditLog
)
from ..schemas import (
    ReviewModerateIn, LeadStatusUpdate, LeadNoteIn, LeadAssignIn,
    BannerIn, CertificationIn, SiteSettingsUpdate, UserCreate, UserUpdate
)
from ..security import require_roles, hash_password, sanitize_html, log_audit
from ..services import recalculate_medicine_rating
from ..storage import process_and_store_image, store_pdf_file

router = APIRouter(prefix="/admin", tags=["Admin CRM & Content"])


# --- Reviews Moderation ---
@router.get("/reviews")
def list_reviews(
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    query = db.query(Review).options(joinedload(Review.medicine))
    if status:
        query = query.filter(Review.status == status)
    total = query.count()
    items = query.order_by(Review.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "items": [
            {
                "id": r.id,
                "medicine_id": r.medicine_id,
                "medicine_brand": r.medicine.brand_name if r.medicine else "",
                "reviewer_name": r.reviewer_name,
                "reviewer_role": r.reviewer_role,
                "city": r.city,
                "license_ref": r.license_ref,
                "rating": r.rating,
                "title": r.title,
                "comment": r.comment,
                "status": r.status,
                "verification": r.verification,
                "rejection_reason": r.rejection_reason,
                "created_at": r.created_at,
            }
            for r in items
        ],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.post("/reviews/{review_id}/approve")
def approve_review(
    review_id: str,
    payload: ReviewModerateIn,
    request: Request,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    rev = db.query(Review).filter(Review.id == review_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found")
    rev.status = "approved"
    rev.verification = payload.verification or "none"
    if payload.comment is not None:
        rev.comment = sanitize_html(payload.comment) or rev.comment
    if payload.title is not None:
        rev.title = sanitize_html(payload.title)
    rev.moderated_by = user.id
    rev.moderated_at = datetime.now(timezone.utc)
    db.flush()
    recalculate_medicine_rating(db, rev.medicine_id)
    log_audit(db, user.id, "review.approve", "review", rev.id, {"verification": rev.verification}, request.client.host if request.client else None)
    db.commit()
    return {"status": "approved", "verification": rev.verification}


@router.post("/reviews/{review_id}/reject")
def reject_review(
    review_id: str,
    payload: ReviewModerateIn,
    request: Request,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    rev = db.query(Review).filter(Review.id == review_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found")
    rev.status = "rejected"
    rev.rejection_reason = payload.rejection_reason or "Does not meet moderation guidelines"
    rev.moderated_by = user.id
    rev.moderated_at = datetime.now(timezone.utc)
    db.flush()
    recalculate_medicine_rating(db, rev.medicine_id)
    log_audit(db, user.id, "review.reject", "review", rev.id, {"reason": rev.rejection_reason}, request.client.host if request.client else None)
    db.commit()
    return {"status": "rejected"}


@router.delete("/reviews/{review_id}")
def delete_review(
    review_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    rev = db.query(Review).filter(Review.id == review_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found")
    med_id = rev.medicine_id
    db.delete(rev)
    db.flush()
    recalculate_medicine_rating(db, med_id)
    log_audit(db, user.id, "review.delete", "review", review_id, ip=request.client.host if request.client else None)
    db.commit()
    return {"message": "Review deleted"}


# --- Leads CRM ---
@router.get("/leads")
def list_leads(
    source: Optional[str] = None,
    status: Optional[str] = None,
    state: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    query = db.query(Lead).options(joinedload(Lead.medicine))
    if source:
        query = query.filter(Lead.source == source)
    if status:
        query = query.filter(Lead.status == status)
    if state:
        query = query.filter(Lead.state.ilike(f"%{state.strip()}%"))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(or_(Lead.name.ilike(term), Lead.firm_name.ilike(term), Lead.phone.ilike(term), Lead.district.ilike(term)))

    total = query.count()
    items = query.order_by(Lead.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "items": [
            {
                "id": l.id,
                "source": l.source,
                "status": l.status,
                "name": l.name,
                "firm_name": l.firm_name,
                "phone": l.phone,
                "whatsapp": l.whatsapp,
                "email": l.email,
                "state": l.state,
                "district": l.district,
                "city": l.city,
                "drug_license_status": l.drug_license_status,
                "gst_status": l.gst_status,
                "medicine_brand": l.medicine.brand_name if l.medicine else None,
                "assigned_to": l.assigned_to,
                "created_at": l.created_at,
            }
            for l in items
        ],
        "total": total,
        "page": page,
        "limit": limit,
    }


@router.get("/leads/export")
def export_leads(
    request: Request,
    status: Optional[str] = None,
    source: Optional[str] = None,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    query = db.query(Lead).options(joinedload(Lead.medicine))
    if status:
        query = query.filter(Lead.status == status)
    if source:
        query = query.filter(Lead.source == source)
    leads = query.order_by(Lead.created_at.desc()).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Date", "Source", "Status", "Name", "Firm", "Phone", "Email", "State", "District", "City", "Drug License", "GST", "Medicine", "Message"])
    for l in leads:
        writer.writerow([
            l.id, l.created_at.isoformat(), l.source, l.status, l.name, l.firm_name or "",
            l.phone, l.email or "", l.state or "", l.district or "", l.city or "",
            l.drug_license_no or l.drug_license_status or "", l.gst_no or l.gst_status or "",
            l.medicine.brand_name if l.medicine else "", l.message or ""
        ])
    log_audit(db, user.id, "lead.export", "lead", None, {"count": len(leads)}, request.client.host if request.client else None)
    db.commit()
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=wellsun_leads_export.csv"},
    )


@router.get("/leads/{lead_id}")
def get_lead_detail(
    lead_id: str,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    lead = (
        db.query(Lead)
        .options(joinedload(Lead.medicine), joinedload(Lead.notes).joinedload(LeadNote.author), joinedload(Lead.history))
        .filter(Lead.id == lead_id)
        .first()
    )
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {
        "id": lead.id,
        "source": lead.source,
        "status": lead.status,
        "name": lead.name,
        "firm_name": lead.firm_name,
        "phone": lead.phone,
        "whatsapp": lead.whatsapp,
        "email": lead.email,
        "state": lead.state,
        "district": lead.district,
        "city": lead.city,
        "drug_license_status": lead.drug_license_status,
        "drug_license_no": lead.drug_license_no,
        "gst_status": lead.gst_status,
        "gst_no": lead.gst_no,
        "medicine_id": lead.medicine_id,
        "medicine_brand": lead.medicine.brand_name if lead.medicine else None,
        "message": lead.message,
        "page_url": lead.page_url,
        "assigned_to": lead.assigned_to,
        "consent_given": lead.consent_given,
        "created_at": lead.created_at,
        "notes": [
            {"id": n.id, "note": n.note, "author_name": n.author.full_name if n.author else "Staff", "created_at": n.created_at}
            for n in lead.notes
        ],
        "history": [
            {"id": h.id, "from_status": h.from_status, "to_status": h.to_status, "changed_at": h.changed_at}
            for h in lead.history
        ],
    }


@router.patch("/leads/{lead_id}/status")
def update_lead_status(
    lead_id: str,
    payload: LeadStatusUpdate,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    old_status = lead.status
    lead.status = payload.status
    db.add(LeadStatusHistory(lead_id=lead.id, from_status=old_status, to_status=payload.status, changed_by=user.id))
    db.commit()
    return {"status": lead.status}


@router.patch("/leads/{lead_id}/assign")
def assign_lead(
    lead_id: str,
    payload: LeadAssignIn,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    lead.assigned_to = payload.assigned_to
    db.commit()
    return {"assigned_to": lead.assigned_to}


@router.post("/leads/{lead_id}/notes", status_code=201)
def add_lead_note(
    lead_id: str,
    payload: LeadNoteIn,
    user: User = Depends(require_roles("super_admin", "sales_executive")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    note = LeadNote(lead_id=lead.id, author_id=user.id, note=payload.note)
    db.add(note)
    db.commit()
    db.refresh(note)
    return {"id": note.id, "note": note.note, "author_name": user.full_name, "created_at": note.created_at}


@router.delete("/leads/{lead_id}")
def delete_lead(
    lead_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    db.delete(lead)
    log_audit(db, user.id, "lead.delete", "lead", lead_id, ip=request.client.host if request.client else None)
    db.commit()
    return {"message": "Lead deleted"}


# --- Banners, Certifications, Documents ---
@router.get("/banners")
def admin_list_banners(user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    return db.query(Banner).order_by(Banner.sort_order.asc()).all()


@router.post("/banners", status_code=201)
def admin_create_banner(payload: BannerIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    b = Banner(**payload.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.delete("/banners/{banner_id}")
def admin_delete_banner(banner_id: str, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    b = db.query(Banner).filter(Banner.id == banner_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Banner not found")
    db.delete(b)
    db.commit()
    return {"message": "Deleted"}


@router.get("/certifications")
def admin_list_certs(user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    return db.query(Certification).order_by(Certification.sort_order.asc()).all()


@router.post("/certifications", status_code=201)
def admin_create_cert(payload: CertificationIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    c = Certification(**payload.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/certifications/{cert_id}")
def admin_delete_cert(cert_id: str, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    c = db.query(Certification).filter(Certification.id == cert_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Certification not found")
    db.delete(c)
    db.commit()
    return {"message": "Deleted"}


@router.get("/documents")
def admin_list_documents(user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    return db.query(Document).order_by(Document.created_at.desc()).all()


@router.post("/documents/upload", status_code=201)
async def admin_upload_document(
    file: UploadFile = File(...),
    kind: str = Form("rate_list"),
    title: str = Form(...),
    version_label: str = Form("v1.0"),
    set_current: bool = Form(True),
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    url = await store_pdf_file(file, folder="documents")
    if set_current and kind in ("rate_list", "product_manual"):
        db.query(Document).filter(Document.kind == kind).update({"is_current": False})
    doc = Document(
        kind=kind,
        title=title,
        file_url=url,
        version_label=version_label,
        is_current=set_current,
        uploaded_by=user.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.post("/upload-image")
async def admin_upload_generic_image(
    file: UploadFile = File(...),
    folder: str = Form("general"),
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
):
    orig, lg, md, sm = await process_and_store_image(file, folder=folder)
    return {"url_original": orig, "url_webp_lg": lg, "url_webp_md": md, "url_webp_sm": sm}


# --- Site Settings (Super Admin) ---
@router.get("/settings")
def admin_get_settings(user: User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    rows = db.query(SiteSetting).all()
    return {r.key: r.value for r in rows}


@router.put("/settings")
def admin_update_settings(
    payload: SiteSettingsUpdate,
    request: Request,
    user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    for k, v in payload.settings.items():
        existing = db.query(SiteSetting).filter(SiteSetting.key == k).first()
        if existing:
            existing.value = v
            existing.updated_by = user.id
        else:
            db.add(SiteSetting(key=k, value=v, updated_by=user.id))
    log_audit(db, user.id, "settings.update", "site_settings", None, {"keys": list(payload.settings.keys())}, request.client.host if request.client else None)
    db.commit()
    return {"message": "Settings saved"}


# --- Users & Audit Logs (Super Admin) ---
@router.get("/users")
def admin_list_users(user: User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "has_2fa": bool(u.totp_secret),
            "last_login_at": u.last_login_at,
            "created_at": u.created_at,
        }
        for u in users
    ]


@router.post("/users", status_code=201)
def admin_create_user(payload: UserCreate, request: Request, user: User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    new_u = User(
        email=email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(new_u)
    db.flush()
    log_audit(db, user.id, "user.create", "user", new_u.id, {"role": new_u.role}, request.client.host if request.client else None)
    db.commit()
    return {"id": new_u.id, "email": new_u.email, "full_name": new_u.full_name, "role": new_u.role}


@router.patch("/users/{target_id}")
def admin_update_user(target_id: str, payload: UserUpdate, request: Request, user: User = Depends(require_roles("super_admin")), db: Session = Depends(get_db)):
    target = db.query(User).filter(User.id == target_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if payload.full_name is not None:
        target.full_name = payload.full_name
    if payload.role is not None:
        target.role = payload.role
    if payload.is_active is not None:
        target.is_active = payload.is_active
    if payload.password:
        target.password_hash = hash_password(payload.password)
    log_audit(db, user.id, "user.update", "user", target.id, ip=request.client.host if request.client else None)
    db.commit()
    return {"message": "User updated"}


@router.get("/audit-logs")
def admin_audit_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    user: User = Depends(require_roles("super_admin")),
    db: Session = Depends(get_db),
):
    query = db.query(AuditLog).options(joinedload(AuditLog.user))
    total = query.count()
    items = query.order_by(AuditLog.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "items": [
            {
                "id": a.id,
                "user_name": a.user.full_name if a.user else "System",
                "user_email": a.user.email if a.user else None,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "diff": a.diff,
                "ip": a.ip,
                "created_at": a.created_at,
            }
            for a in items
        ],
        "total": total,
        "page": page,
        "limit": limit,
    }
