import re
import smtplib
from email.message import EmailMessage
from typing import Optional
import httpx
from sqlalchemy.orm import Session
from sqlalchemy import func

from .config import get_settings
from .models import Medicine, Review, Lead

settings = get_settings()


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9\s-]", "", text).strip().lower()
    return re.sub(r"[\s_-]+", "-", s)


def build_composition_summary(compositions) -> str:
    parts = []
    for c in sorted(compositions, key=lambda x: x.sort_order):
        val = float(c.strength)
        strength_str = str(int(val)) if val.is_integer() else f"{val:g}"
        salt_name = c.salt.name if c.salt else ""
        parts.append(f"{salt_name} {strength_str} {c.unit}")
    return " + ".join(parts)


def recalculate_medicine_rating(db: Session, medicine_id: str) -> None:
    stats = (
        db.query(func.count(Review.id), func.avg(Review.rating))
        .filter(Review.medicine_id == medicine_id, Review.status == "approved")
        .first()
    )
    count = int(stats[0] or 0)
    avg = round(float(stats[1] or 0), 1)
    med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if med:
        med.review_count = count
        med.avg_rating = avg


def serialize_medicine_card(med: Medicine) -> dict:
    primary_img = next((img for img in med.images if img.is_primary), med.images[0] if med.images else None)
    return {
        "id": med.id,
        "brand_name": med.brand_name,
        "slug": med.slug,
        "tagline": med.tagline,
        "category_id": med.category_id,
        "category_name": med.category.name if med.category else "",
        "category_slug": med.category.slug if med.category else "",
        "dosage_form_id": med.dosage_form_id,
        "dosage_form_name": med.dosage_form.name if med.dosage_form else "",
        "packaging_type_name": med.packaging_type.name if med.packaging_type else None,
        "pack_size": med.pack_size,
        "composition_summary": med.composition_summary,
        "rx_schedule": med.rx_schedule,
        "mrp": float(med.mrp) if med.mrp is not None else None,
        "show_mrp_public": med.show_mrp_public,
        "is_featured": med.is_featured,
        "is_new_launch": med.is_new_launch,
        "status": med.status,
        "avg_rating": float(med.avg_rating or 0),
        "review_count": med.review_count or 0,
        "primary_image": {
            "id": primary_img.id,
            "url_original": primary_img.url_original,
            "url_webp_lg": primary_img.url_webp_lg,
            "url_webp_md": primary_img.url_webp_md,
            "url_webp_sm": primary_img.url_webp_sm,
            "alt_text": primary_img.alt_text,
            "role": primary_img.role,
            "is_primary": primary_img.is_primary,
            "sort_order": primary_img.sort_order,
        } if primary_img else None,
        "updated_at": med.updated_at,
    }


def serialize_medicine_detail(med: Medicine, include_hidden_mrp: bool = False) -> dict:
    data = serialize_medicine_card(med)
    if not include_hidden_mrp and not med.show_mrp_public:
        data["mrp"] = None
    data.update({
        "packaging_type_id": med.packaging_type_id,
        "hsn_code": med.hsn_code,
        "key_properties": med.key_properties,
        "indications": med.indications,
        "mechanism_of_action": med.mechanism_of_action,
        "dosage_administration": med.dosage_administration,
        "side_effects": med.side_effects,
        "contraindications": med.contraindications,
        "storage_conditions": med.storage_conditions,
        "shelf_life_months": med.shelf_life_months,
        "regulatory_signoff": med.regulatory_signoff,
        "seo_title": med.seo_title,
        "seo_description": med.seo_description,
        "published_at": med.published_at,
        "compositions": [
            {
                "id": c.id,
                "salt_id": c.salt_id,
                "salt_name": c.salt.name if c.salt else "",
                "strength": float(c.strength),
                "unit": c.unit,
                "sort_order": c.sort_order,
            }
            for c in sorted(med.compositions, key=lambda x: x.sort_order)
        ],
        "images": [
            {
                "id": img.id,
                "url_original": img.url_original,
                "url_webp_lg": img.url_webp_lg,
                "url_webp_md": img.url_webp_md,
                "url_webp_sm": img.url_webp_sm,
                "alt_text": img.alt_text,
                "role": img.role,
                "is_primary": img.is_primary,
                "sort_order": img.sort_order,
            }
            for img in sorted(med.images, key=lambda x: x.sort_order)
        ],
    })
    return data


async def verify_recaptcha(token: Optional[str], ip: Optional[str] = None) -> float:
    if not settings.RECAPTCHA_SECRET_KEY:
        return 1.0
    if not token:
        return 0.0
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                "https://www.google.com/recaptcha/api/siteverify",
                data={"secret": settings.RECAPTCHA_SECRET_KEY, "response": token, "remoteip": ip or ""},
            )
            data = resp.json()
            if not data.get("success"):
                return 0.0
            return float(data.get("score", 0.0))
    except Exception:
        return 0.5


def send_lead_notification(lead: Lead, recipient_emails: list[str]) -> None:
    if not settings.SMTP_HOST or not recipient_emails:
        return
    try:
        msg = EmailMessage()
        msg["Subject"] = f"[Wellsun Lead] {lead.source.replace('_', ' ').title()} - {lead.name}"
        msg["From"] = settings.SMTP_FROM_EMAIL
        msg["To"] = ", ".join(recipient_emails)
        msg.set_content(
            f"New lead received on Wellsun India Platform:\n\n"
            f"Source: {lead.source}\n"
            f"Name: {lead.name}\n"
            f"Firm: {lead.firm_name or '-'}\n"
            f"Phone: {lead.phone}\n"
            f"Location: {lead.city or ''} {lead.district or ''} {lead.state or ''}\n"
            f"Message: {lead.message or '-'}\n"
        )
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=5) as server:
            server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass
