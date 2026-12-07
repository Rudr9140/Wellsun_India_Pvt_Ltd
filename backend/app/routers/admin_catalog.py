import csv
import io
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, or_

from ..database import get_db
from ..models import (
    User, Medicine, MedicineComposition, MedicineImage, Category,
    DosageForm, PackagingType, Salt, Review, Lead, DocumentDownload, ImportJob
)
from ..schemas import (
    MedicineIn, CategoryIn, DosageFormIn, PackagingTypeIn, SaltIn
)
from ..security import get_current_user, require_roles, sanitize_html, log_audit
from ..services import slugify, build_composition_summary, serialize_medicine_card, serialize_medicine_detail
from ..storage import process_and_store_image

router = APIRouter(prefix="/admin", tags=["Admin Catalog"])


@router.get("/dashboard/kpis")
def dashboard_kpis(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    live_meds = db.query(func.count(Medicine.id)).filter(Medicine.status == "published", Medicine.deleted_at.is_(None)).scalar() or 0
    draft_meds = db.query(func.count(Medicine.id)).filter(Medicine.status == "draft", Medicine.deleted_at.is_(None)).scalar() or 0
    new_leads = db.query(func.count(Lead.id)).filter(Lead.status == "new").scalar() or 0
    pending_reviews = db.query(func.count(Review.id)).filter(Review.status == "pending").scalar() or 0
    pdf_downloads = db.query(func.count(DocumentDownload.id)).scalar() or 0

    # 14-day leads sparkline
    since = datetime.now(timezone.utc) - timedelta(days=13)
    recent_leads = db.query(Lead).filter(Lead.created_at >= since).all()
    counts_by_day = {}
    for i in range(14):
        d = (since + timedelta(days=i)).strftime("%Y-%m-%d")
        counts_by_day[d] = 0
    for ld in recent_leads:
        d = ld.created_at.strftime("%Y-%m-%d")
        if d in counts_by_day:
            counts_by_day[d] += 1

    latest_leads = db.query(Lead).order_by(Lead.created_at.desc()).limit(5).all()
    pending_revs = (
        db.query(Review)
        .options(joinedload(Review.medicine))
        .filter(Review.status == "pending")
        .order_by(Review.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "kpis": {
            "live_medicines": live_meds,
            "draft_medicines": draft_meds,
            "new_leads": new_leads,
            "pending_reviews": pending_reviews,
            "pdf_downloads": pdf_downloads,
        },
        "leads_trend": [{"date": k, "count": v} for k, v in counts_by_day.items()],
        "recent_leads": [
            {
                "id": l.id,
                "name": l.name,
                "firm_name": l.firm_name,
                "source": l.source,
                "status": l.status,
                "state": l.state,
                "created_at": l.created_at,
            }
            for l in latest_leads
        ],
        "pending_reviews_list": [
            {
                "id": r.id,
                "medicine_brand": r.medicine.brand_name if r.medicine else "",
                "reviewer_name": r.reviewer_name,
                "reviewer_role": r.reviewer_role,
                "rating": r.rating,
                "created_at": r.created_at,
            }
            for r in pending_revs
        ],
    }


# --- Medicines CRUD ---
@router.get("/medicines")
def admin_list_medicines(
    q: Optional[str] = None,
    status: Optional[str] = None,
    category_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Medicine)
        .options(joinedload(Medicine.category), joinedload(Medicine.dosage_form), joinedload(Medicine.packaging_type), joinedload(Medicine.images))
        .filter(Medicine.deleted_at.is_(None))
    )
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(or_(Medicine.brand_name.ilike(term), Medicine.composition_summary.ilike(term)))
    if status:
        query = query.filter(Medicine.status == status)
    if category_id:
        query = query.filter(Medicine.category_id == category_id)

    total = query.count()
    items = query.order_by(Medicine.updated_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "items": [serialize_medicine_card(m) for m in items],
        "total": total,
        "page": page,
        "limit": limit,
        "pages": (total + limit - 1) // limit,
    }


def _apply_compositions(db: Session, med: Medicine, comp_rows):
    med.compositions.clear()
    db.flush()
    for idx, row in enumerate(comp_rows):
        salt_id = row.salt_id
        if not salt_id and row.salt_name:
            name_clean = row.salt_name.strip()
            existing = db.query(Salt).filter(func.lower(Salt.name) == name_clean.lower()).first()
            if existing:
                salt_id = existing.id
            else:
                new_salt = Salt(name=name_clean, slug=slugify(name_clean))
                db.add(new_salt)
                db.flush()
                salt_id = new_salt.id
        if not salt_id:
            raise HTTPException(status_code=400, detail="Each composition row requires a salt_id or salt_name")
        salt_obj = db.query(Salt).filter(Salt.id == salt_id).first()
        if not salt_obj:
            raise HTTPException(status_code=400, detail=f"Salt ID {salt_id} not found")

        comp = MedicineComposition(
            medicine_id=med.id,
            salt_id=salt_id,
            strength=row.strength,
            unit=row.unit,
            sort_order=row.sort_order if row.sort_order is not None else idx,
        )
        comp.salt = salt_obj
        med.compositions.append(comp)
    med.composition_summary = build_composition_summary(med.compositions)


@router.post("/medicines", status_code=201)
def create_medicine(
    payload: MedicineIn,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    slug = slugify(payload.slug or payload.brand_name)
    if db.query(Medicine).filter(Medicine.slug == slug).first():
        slug = f"{slug}-{uuid.uuid4().hex[:4]}"

    med = Medicine(
        brand_name=payload.brand_name.strip(),
        slug=slug,
        tagline=payload.tagline,
        category_id=payload.category_id,
        dosage_form_id=payload.dosage_form_id,
        packaging_type_id=payload.packaging_type_id,
        pack_size=payload.pack_size,
        key_properties=sanitize_html(payload.key_properties),
        indications=sanitize_html(payload.indications),
        mechanism_of_action=sanitize_html(payload.mechanism_of_action),
        dosage_administration=sanitize_html(payload.dosage_administration),
        side_effects=sanitize_html(payload.side_effects),
        contraindications=sanitize_html(payload.contraindications),
        storage_conditions=payload.storage_conditions,
        shelf_life_months=payload.shelf_life_months,
        rx_schedule=payload.rx_schedule,
        hsn_code=payload.hsn_code,
        mrp=payload.mrp,
        show_mrp_public=payload.show_mrp_public,
        is_featured=payload.is_featured,
        is_new_launch=payload.is_new_launch,
        regulatory_signoff=payload.regulatory_signoff,
        seo_title=payload.seo_title,
        seo_description=payload.seo_description,
        status="draft",
        created_by=user.id,
        updated_by=user.id,
    )
    db.add(med)
    db.flush()
    _apply_compositions(db, med, payload.compositions)
    log_audit(db, user.id, "medicine.create", "medicine", med.id, {"brand": med.brand_name}, request.client.host if request.client else None)
    db.commit()
    db.refresh(med)
    return serialize_medicine_detail(med, include_hidden_mrp=True)


@router.get("/medicines/{med_id}")
def admin_get_medicine(
    med_id: str,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = (
        db.query(Medicine)
        .options(
            joinedload(Medicine.category),
            joinedload(Medicine.dosage_form),
            joinedload(Medicine.packaging_type),
            joinedload(Medicine.compositions).joinedload(MedicineComposition.salt),
            joinedload(Medicine.images),
        )
        .filter(Medicine.id == med_id, Medicine.deleted_at.is_(None))
        .first()
    )
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return serialize_medicine_detail(med, include_hidden_mrp=True)


@router.put("/medicines/{med_id}")
def update_medicine(
    med_id: str,
    payload: MedicineIn,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = db.query(Medicine).filter(Medicine.id == med_id, Medicine.deleted_at.is_(None)).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")

    if payload.slug:
        new_slug = slugify(payload.slug)
        conflict = db.query(Medicine).filter(Medicine.slug == new_slug, Medicine.id != med.id).first()
        if conflict:
            raise HTTPException(status_code=400, detail="Slug already in use")
        med.slug = new_slug

    med.brand_name = payload.brand_name.strip()
    med.tagline = payload.tagline
    med.category_id = payload.category_id
    med.dosage_form_id = payload.dosage_form_id
    med.packaging_type_id = payload.packaging_type_id
    med.pack_size = payload.pack_size
    med.key_properties = sanitize_html(payload.key_properties)
    med.indications = sanitize_html(payload.indications)
    med.mechanism_of_action = sanitize_html(payload.mechanism_of_action)
    med.dosage_administration = sanitize_html(payload.dosage_administration)
    med.side_effects = sanitize_html(payload.side_effects)
    med.contraindications = sanitize_html(payload.contraindications)
    med.storage_conditions = payload.storage_conditions
    med.shelf_life_months = payload.shelf_life_months
    med.rx_schedule = payload.rx_schedule
    med.hsn_code = payload.hsn_code
    med.mrp = payload.mrp
    med.show_mrp_public = payload.show_mrp_public
    med.is_featured = payload.is_featured
    med.is_new_launch = payload.is_new_launch
    med.regulatory_signoff = payload.regulatory_signoff
    med.seo_title = payload.seo_title
    med.seo_description = payload.seo_description
    med.updated_by = user.id

    _apply_compositions(db, med, payload.compositions)
    log_audit(db, user.id, "medicine.update", "medicine", med.id, {"brand": med.brand_name}, request.client.host if request.client else None)
    db.commit()
    db.refresh(med)
    return serialize_medicine_detail(med, include_hidden_mrp=True)


@router.post("/medicines/{med_id}/publish")
def publish_medicine(
    med_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = db.query(Medicine).options(joinedload(Medicine.images), joinedload(Medicine.compositions)).filter(Medicine.id == med_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    errors = []
    if not med.compositions:
        errors.append("At least 1 composition row is required")
    if not med.indications:
        errors.append("Indications are required")
    if not med.images:
        errors.append("At least 1 product image is required to publish")
    if not med.regulatory_signoff:
        errors.append("Regulatory sign-off checkbox must be confirmed before publishing")
    if errors:
        raise HTTPException(status_code=400, detail="; ".join(errors))

    med.status = "published"
    med.published_at = med.published_at or datetime.now(timezone.utc)
    med.updated_by = user.id
    log_audit(db, user.id, "medicine.publish", "medicine", med.id, ip=request.client.host if request.client else None)
    db.commit()
    return {"status": "published", "published_at": med.published_at}


@router.post("/medicines/{med_id}/unpublish")
def unpublish_medicine(
    med_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = db.query(Medicine).filter(Medicine.id == med_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    med.status = "unpublished"
    med.updated_by = user.id
    log_audit(db, user.id, "medicine.unpublish", "medicine", med.id, ip=request.client.host if request.client else None)
    db.commit()
    return {"status": "unpublished"}


@router.post("/medicines/{med_id}/duplicate")
def duplicate_medicine(
    med_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    orig = db.query(Medicine).options(joinedload(Medicine.compositions)).filter(Medicine.id == med_id).first()
    if not orig:
        raise HTTPException(status_code=404, detail="Medicine not found")
    copy_med = Medicine(
        brand_name=f"{orig.brand_name} (Copy)",
        slug=f"{orig.slug}-copy-{uuid.uuid4().hex[:4]}",
        tagline=orig.tagline,
        category_id=orig.category_id,
        dosage_form_id=orig.dosage_form_id,
        packaging_type_id=orig.packaging_type_id,
        pack_size=orig.pack_size,
        composition_summary=orig.composition_summary,
        key_properties=orig.key_properties,
        indications=orig.indications,
        mechanism_of_action=orig.mechanism_of_action,
        dosage_administration=orig.dosage_administration,
        side_effects=orig.side_effects,
        contraindications=orig.contraindications,
        storage_conditions=orig.storage_conditions,
        shelf_life_months=orig.shelf_life_months,
        rx_schedule=orig.rx_schedule,
        hsn_code=orig.hsn_code,
        mrp=orig.mrp,
        show_mrp_public=orig.show_mrp_public,
        status="draft",
        created_by=user.id,
        updated_by=user.id,
    )
    db.add(copy_med)
    db.flush()
    for c in orig.compositions:
        db.add(MedicineComposition(
            medicine_id=copy_med.id, salt_id=c.salt_id, strength=c.strength, unit=c.unit, sort_order=c.sort_order
        ))
    log_audit(db, user.id, "medicine.duplicate", "medicine", copy_med.id, {"from": orig.id}, request.client.host if request.client else None)
    db.commit()
    return {"id": copy_med.id, "slug": copy_med.slug}


@router.delete("/medicines/{med_id}")
def archive_medicine(
    med_id: str,
    request: Request,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = db.query(Medicine).filter(Medicine.id == med_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    med.status = "archived"
    med.deleted_at = datetime.now(timezone.utc)
    log_audit(db, user.id, "medicine.archive", "medicine", med.id, ip=request.client.host if request.client else None)
    db.commit()
    return {"message": "Medicine archived"}


@router.post("/medicines/bulk")
def bulk_medicine_action(
    payload: dict,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    ids = payload.get("ids", [])
    action = payload.get("action")
    if not ids:
        return {"updated": 0}
    meds = db.query(Medicine).filter(Medicine.id.in_(ids)).all()
    for m in meds:
        if action == "unpublish":
            m.status = "unpublished"
        elif action == "toggle_new_launch":
            m.is_new_launch = not m.is_new_launch
        elif action == "category" and payload.get("category_id"):
            m.category_id = int(payload["category_id"])
    db.commit()
    return {"updated": len(meds)}


# --- Images ---
@router.post("/medicines/{med_id}/images", status_code=201)
async def upload_medicine_image(
    med_id: str,
    file: UploadFile = File(...),
    role: str = Form("other"),
    alt_text: str = Form(""),
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    med = db.query(Medicine).options(joinedload(Medicine.images)).filter(Medicine.id == med_id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    if len(med.images) >= 5:
        raise HTTPException(status_code=400, detail="Maximum 5 images allowed per medicine")

    orig, lg, md, sm = await process_and_store_image(file, folder=f"medicines/{med.slug}")
    is_primary = len(med.images) == 0
    img = MedicineImage(
        medicine_id=med.id,
        url_original=orig,
        url_webp_lg=lg,
        url_webp_md=md,
        url_webp_sm=sm,
        alt_text=alt_text or f"{med.brand_name} packaging",
        role=role,
        is_primary=is_primary,
        sort_order=len(med.images),
    )
    db.add(img)
    db.commit()
    db.refresh(img)
    return img


@router.patch("/medicines/{med_id}/images/{img_id}/primary")
def set_primary_image(
    med_id: str,
    img_id: str,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    imgs = db.query(MedicineImage).filter(MedicineImage.medicine_id == med_id).all()
    found = False
    for im in imgs:
        if im.id == img_id:
            im.is_primary = True
            found = True
        else:
            im.is_primary = False
    if not found:
        raise HTTPException(status_code=404, detail="Image not found")
    db.commit()
    return {"message": "Primary image updated"}


@router.patch("/medicines/{med_id}/images/reorder")
def reorder_images(
    med_id: str,
    payload: dict,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    order_ids: List[str] = payload.get("image_ids", [])
    imgs = {im.id: im for im in db.query(MedicineImage).filter(MedicineImage.medicine_id == med_id).all()}
    for idx, iid in enumerate(order_ids):
        if iid in imgs:
            imgs[iid].sort_order = idx
    db.commit()
    return {"message": "Reordered"}


@router.delete("/medicines/{med_id}/images/{img_id}")
def delete_medicine_image(
    med_id: str,
    img_id: str,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    img = db.query(MedicineImage).filter(MedicineImage.id == img_id, MedicineImage.medicine_id == med_id).first()
    if not img:
        raise HTTPException(status_code=404, detail="Image not found")
    was_primary = img.is_primary
    db.delete(img)
    db.flush()
    if was_primary:
        nxt = db.query(MedicineImage).filter(MedicineImage.medicine_id == med_id).order_by(MedicineImage.sort_order.asc()).first()
        if nxt:
            nxt.is_primary = True
    db.commit()
    return {"message": "Image deleted"}


# --- Bulk Importer ---
@router.get("/imports/template")
def download_import_template(user: User = Depends(require_roles("super_admin", "catalog_manager"))):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "brand_name", "slug", "tagline", "category", "dosage_form", "packaging_type",
        "pack_size", "composition", "rx_schedule", "indications", "storage_conditions", "hsn_code", "mrp"
    ])
    writer.writerow([
        "Welpan-DSR", "welpan-dsr", "Sustained Relief PPI", "Gastro & PPI", "Capsule", "Alu-Alu Strip",
        "10 x 10 Alu-Alu", "Pantoprazole 40 mg + Domperidone 30 mg", "rx_schedule_h",
        "GERD, Acid Peptic Disorders", "Store below 25°C in a dry place", "30049099", "145.00"
    ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=wellsun_catalog_template.csv"},
    )


@router.post("/imports")
async def upload_import_csv(
    file: UploadFile = File(...),
    mode: str = Form("upsert"),
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    raw = (await file.read()).decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(raw))
    rows_preview = []
    ok_count = 0
    err_count = 0

    cats = {c.name.lower(): c.id for c in db.query(Category).all()}
    forms = {f.name.lower(): f.id for f in db.query(DosageForm).all()}

    for idx, row in enumerate(reader, start=2):
        errs = []
        brand = (row.get("brand_name") or "").strip()
        cat_name = (row.get("category") or "").strip()
        form_name = (row.get("dosage_form") or "").strip()
        pack_size = (row.get("pack_size") or "").strip()
        comp = (row.get("composition") or "").strip()

        if not brand:
            errs.append("Missing brand_name")
        if cat_name.lower() not in cats:
            errs.append(f"Unknown category '{cat_name}'")
        if form_name.lower() not in forms:
            errs.append(f"Unknown dosage_form '{form_name}'")
        if not pack_size:
            errs.append("Missing pack_size")
        if not comp:
            errs.append("Missing composition")

        if errs:
            err_count += 1
        else:
            ok_count += 1
        rows_preview.append({"row": idx, "brand_name": brand, "slug": row.get("slug") or slugify(brand), "errors": errs, "data": row})

    job = ImportJob(
        created_by=user.id,
        file_url=file.filename or "import.csv",
        mode=mode,
        status="validated",
        total_rows=len(rows_preview),
        ok_rows=ok_count,
        error_rows=err_count,
        preview_data={"rows": rows_preview},
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {
        "id": job.id,
        "status": job.status,
        "total_rows": job.total_rows,
        "ok_rows": job.ok_rows,
        "error_rows": job.error_rows,
        "rows": rows_preview[:50],
    }


@router.post("/imports/{job_id}/commit")
def commit_import_job(
    job_id: str,
    user: User = Depends(require_roles("super_admin", "catalog_manager")),
    db: Session = Depends(get_db),
):
    job = db.query(ImportJob).filter(ImportJob.id == job_id).first()
    if not job or not job.preview_data:
        raise HTTPException(status_code=404, detail="Import job not found")

    cats = {c.name.lower(): c.id for c in db.query(Category).all()}
    forms = {f.name.lower(): f.id for f in db.query(DosageForm).all()}
    packs = {p.name.lower(): p.id for p in db.query(PackagingType).all()}

    imported = 0
    for item in job.preview_data.get("rows", []):
        if item["errors"]:
            continue
        d = item["data"]
        slug = slugify(d.get("slug") or d["brand_name"])
        existing = db.query(Medicine).filter(Medicine.slug == slug).first()
        if existing and job.mode == "create_only":
            continue

        med = existing or Medicine(slug=slug, created_by=user.id, status="draft")
        med.brand_name = d["brand_name"].strip()
        med.tagline = d.get("tagline")
        med.category_id = cats[d["category"].strip().lower()]
        med.dosage_form_id = forms[d["dosage_form"].strip().lower()]
        pk = (d.get("packaging_type") or "").strip().lower()
        med.packaging_type_id = packs.get(pk)
        med.pack_size = d["pack_size"].strip()
        med.composition_summary = d["composition"].strip()
        med.rx_schedule = (d.get("rx_schedule") or "rx_schedule_h").strip()
        med.indications = d.get("indications")
        med.storage_conditions = d.get("storage_conditions")
        med.hsn_code = d.get("hsn_code")
        try:
            med.mrp = float(d["mrp"]) if d.get("mrp") else None
        except ValueError:
            pass
        med.updated_by = user.id
        if not existing:
            db.add(med)
        imported += 1

    job.status = "completed"
    job.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"imported": imported, "status": "completed"}


# --- Master Data CRUD ---
@router.get("/categories")
def admin_get_categories(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.sort_order.asc(), Category.name.asc()).all()


@router.post("/categories", status_code=201)
def admin_create_category(payload: CategoryIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    cat = Category(name=payload.name, slug=slugify(payload.slug or payload.name), icon=payload.icon, description=payload.description, sort_order=payload.sort_order, is_active=payload.is_active)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{cat_id}")
def admin_update_category(cat_id: int, payload: CategoryIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    cat.name = payload.name
    cat.slug = slugify(payload.slug or payload.name)
    cat.icon = payload.icon
    cat.description = payload.description
    cat.sort_order = payload.sort_order
    cat.is_active = payload.is_active
    db.commit()
    return cat


@router.get("/dosage-forms")
def admin_get_forms(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(DosageForm).order_by(DosageForm.name.asc()).all()


@router.post("/dosage-forms", status_code=201)
def admin_create_form(payload: DosageFormIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    obj = DosageForm(name=payload.name, slug=slugify(payload.slug or payload.name), icon=payload.icon)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/packaging-types")
def admin_get_packs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(PackagingType).order_by(PackagingType.name.asc()).all()


@router.post("/packaging-types", status_code=201)
def admin_create_pack(payload: PackagingTypeIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    obj = PackagingType(name=payload.name, slug=slugify(payload.slug or payload.name))
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/salts")
def admin_get_salts(q: Optional[str] = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Salt)
    if q:
        query = query.filter(Salt.name.ilike(f"%{q.strip()}%"))
    return query.order_by(Salt.name.asc()).limit(50).all()


@router.post("/salts", status_code=201)
def admin_create_salt(payload: SaltIn, user: User = Depends(require_roles("super_admin", "catalog_manager")), db: Session = Depends(get_db)):
    obj = Salt(name=payload.name, slug=slugify(payload.slug or payload.name))
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj
