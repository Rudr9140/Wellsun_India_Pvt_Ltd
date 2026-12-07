import io
from datetime import datetime, date, timezone
from pathlib import Path
from PIL import Image, ImageDraw
from sqlalchemy.orm import Session

from .config import get_settings
from .models import (
    User, Category, DosageForm, PackagingType, Salt, Medicine,
    MedicineComposition, MedicineImage, Review, Lead, LeadStatusHistory,
    Document, Banner, Certification, SiteSetting
)
from .security import hash_password
from .services import slugify, build_composition_summary, recalculate_medicine_rating

settings = get_settings()


def _create_product_packaging_webp(slug: str, brand: str, comp: str, form: str, accent_rgb: tuple) -> tuple[str, str, str, str]:
    """Generate clean pharmaceutical carton/pack mockup WebP images in lg/md/sm."""
    folder = Path(settings.UPLOAD_DIR) / "medicines" / slug
    folder.mkdir(parents=True, exist_ok=True)

    img = Image.new("RGB", (900, 900), (244, 247, 246))
    draw = ImageDraw.Draw(img)

    # Subtle outer card
    draw.rounded_rectangle([90, 140, 810, 760], radius=28, fill=(255, 255, 255), outline=(215, 226, 222), width=3)
    # Top medical green/accent header bar on carton
    draw.rounded_rectangle([90, 140, 810, 290], radius=28, fill=accent_rgb)
    draw.rectangle([90, 250, 810, 290], fill=accent_rgb)

    # Brand mark & label
    draw.text((135, 185), "WELLSUN INDIA PVT. LTD.", fill=(255, 255, 255))
    draw.text((135, 225), f"WHO-GMP CERTIFIED  |  {form.upper()}", fill=(225, 245, 238))

    # Brand name & composition
    draw.text((135, 345), brand, fill=(15, 45, 74))
    draw.text((135, 405), comp[:54], fill=(91, 101, 112))
    if len(comp) > 54:
        draw.text((135, 435), comp[54:108], fill=(91, 101, 112))

    # Pill / blister / bottle graphic motif
    draw.rounded_rectangle([135, 510, 765, 675], radius=16, fill=(244, 247, 246), outline=(225, 232, 230), width=2)
    for x in range(185, 720, 95):
        draw.ellipse([x, 545, x + 52, 595], fill=accent_rgb)
        draw.ellipse([x + 12, 557, x + 40, 583], fill=(255, 255, 255))
    draw.text((160, 625), "For Registered Medical Practitioners & Licensed Pharmacies", fill=(100, 110, 120))

    orig_path = folder / f"{slug}_orig.jpg"
    img.save(orig_path, format="JPEG", quality=90)

    urls = {"orig": f"/uploads/medicines/{slug}/{slug}_orig.jpg"}
    for label, dim in (("lg", 1200), ("md", 600), ("sm", 300)):
        c = img.copy()
        c.thumbnail((dim, dim), Image.Resampling.LANCZOS)
        p = folder / f"{slug}_{label}.webp"
        c.save(p, format="WEBP", quality=85)
        urls[label] = f"/uploads/medicines/{slug}/{slug}_{label}.webp"

    return urls["orig"], urls["lg"], urls["md"], urls["sm"]


def _create_sample_rate_list_pdf() -> str:
    folder = Path(settings.UPLOAD_DIR) / "documents"
    folder.mkdir(parents=True, exist_ok=True)
    pdf_path = folder / "wellsun_master_rate_list_2026.pdf"
    if not pdf_path.exists():
        # Minimal valid PDF document
        content = (
            b"%PDF-1.4\n"
            b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
            b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
            b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
            b"4 0 obj << /Length 220 >> stream\n"
            b"BT /F1 18 Tf 50 720 Td (Wellsun India Pvt. Ltd. - Master B2B Rate List 2026) Tj "
            b"0 -32 Td /F1 11 Tf (WHO-GMP & ISO 9001:2015 Certified Formulations) Tj "
            b"0 -24 Td (Contact: info@wellsun.in | WhatsApp: +91-9876543210) Tj ET\n"
            b"endstream endobj\n"
            b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
            b"xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n"
            b"0000000115 00000 n \n0000000241 00000 n \n0000000511 00000 n \n"
            b"trailer << /Size 6 /Root 1 0 R >>\nstartxref\n579\n%%EOF\n"
        )
        pdf_path.write_bytes(content)
    return "/uploads/documents/wellsun_master_rate_list_2026.pdf"


def seed_database(db: Session) -> None:
    if db.query(User).first():
        return

    # 1. Users
    super_admin = User(
        email="superadmin@wellsun.in",
        full_name="Rajeshwar Verma",
        password_hash=hash_password("Wellsun@2026"),
        role="super_admin",
        is_active=True,
    )
    catalog_mgr = User(
        email="catalog@wellsun.in",
        full_name="Priya Nair",
        password_hash=hash_password("Wellsun@2026"),
        role="catalog_manager",
        is_active=True,
    )
    sales_exec = User(
        email="sales@wellsun.in",
        full_name="Amitabh Kulkarni",
        password_hash=hash_password("Wellsun@2026"),
        role="sales_executive",
        is_active=True,
    )
    db.add_all([super_admin, catalog_mgr, sales_exec])
    db.flush()

    # 2. Categories
    cat_specs = [
        ("Gastro & PPI", "gastro-ppi", "Stethoscope", "Proton pump inhibitors, antacids, and digestive enzymes.", 1),
        ("Antibiotics", "antibiotics", "ShieldPlus", "Broad-spectrum oral and injectable anti-infectives.", 2),
        ("Cardiac & Diabetic", "cardiac-diabetic", "HeartPulse", "Antihypertensives, statins, and glycemic care.", 3),
        ("Pain & Ortho", "pain-ortho", "Activity", "Analgesics, anti-inflammatories, and bone health.", 4),
        ("Respiratory", "respiratory", "Wind", "Anti-allergics, bronchodilators, and cough formulations.", 5),
        ("Pediatric & Syrups", "pediatric-syrups", "Baby", "Gentle pediatric drops and palatable suspensions.", 6),
        ("Dermatology", "dermatology", "Sparkles", "Topical antifungals, creams, and skin care.", 7),
        ("Nutraceuticals", "nutraceuticals", "Pill", "Vitamins, minerals, and immunity boosters.", 8),
    ]
    cats = {}
    for name, slug, icon, desc, order in cat_specs:
        c = Category(name=name, slug=slug, icon=icon, description=desc, sort_order=order, is_active=True)
        db.add(c)
        cats[slug] = c

    # 3. Dosage Forms
    form_specs = [
        ("Tablet", "tablet", "Tablet"),
        ("Capsule", "capsule", "Capsule"),
        ("Syrup", "syrup", "Syrup"),
        ("Injection", "injection", "Injection"),
        ("Ointment", "ointment", "Ointment"),
        ("Drops", "drops", "Drops"),
    ]
    forms = {}
    for name, slug, icon in form_specs:
        f = DosageForm(name=name, slug=slug, icon=icon)
        db.add(f)
        forms[slug] = f

    # 4. Packaging Types
    pack_specs = [
        ("Alu-Alu Strip", "alu-alu-strip"),
        ("Blister Pack", "blister-pack"),
        ("PET Bottle", "pet-bottle"),
        ("Glass Vial", "glass-vial"),
        ("Laminated Tube", "laminated-tube"),
        ("Dropper Bottle", "dropper-bottle"),
    ]
    packs = {}
    for name, slug in pack_specs:
        p = PackagingType(name=name, slug=slug)
        db.add(p)
        packs[slug] = p

    # 5. Salts
    salt_names = [
        "Pantoprazole", "Domperidone", "Cefixime", "Ofloxacin", "Amoxycillin",
        "Clavulanic Acid", "Metformin", "Glimepiride", "Telmisartan", "Amlodipine",
        "Aceclofenac", "Paracetamol", "Serratiopeptidase", "Montelukast", "Levocetirizine",
        "Cholecalciferol", "Methylcobalamin", "Azithromycin", "Luliconazole", "Ambroxol"
    ]
    salts = {}
    for sname in salt_names:
        s = Salt(name=sname, slug=slugify(sname))
        db.add(s)
        salts[sname] = s
    db.flush()

    # 6. Medicines
    med_specs = [
        {
            "brand_name": "Welpan-DSR",
            "tagline": "Sustained-release dual action for GERD & acid reflux",
            "cat": "gastro-ppi", "form": "capsule", "pack": "alu-alu-strip",
            "pack_size": "10 x 10 Alu-Alu Strip",
            "comps": [("Pantoprazole", 40, "mg"), ("Domperidone", 30, "mg")],
            "rx": "rx_schedule_h", "hsn": "30049099", "mrp": 148.00,
            "featured": True, "new_launch": False, "color": (11, 110, 79),
            "indications": "<p>Gastroesophageal reflux disease (GERD), erosive esophagitis, Zollinger-Ellison syndrome, and dyspepsia.</p>",
            "moa": "<p>Pantoprazole irreversibly inhibits H+/K+-ATPase in gastric parietal cells; Domperidone blocks peripheral D2 receptors to enhance gastric emptying.</p>",
            "dosage": "<p>One capsule once daily before breakfast, or as directed by the physician.</p>",
            "side_effects": "<p>Dry mouth, mild headache, dizziness, or transient abdominal discomfort.</p>",
            "storage": "Store below 25°C in a dry place, protected from light.",
        },
        {
            "brand_name": "Welclav-625",
            "tagline": "Broad-spectrum beta-lactamase stable antibiotic",
            "cat": "antibiotics", "form": "tablet", "pack": "alu-alu-strip",
            "pack_size": "10 x 10 Alu-Alu Strip",
            "comps": [("Amoxycillin", 500, "mg"), ("Clavulanic Acid", 125, "mg")],
            "rx": "rx_schedule_h", "hsn": "30041020", "mrp": 215.00,
            "featured": True, "new_launch": False, "color": (15, 45, 74),
            "indications": "<p>Upper and lower respiratory tract infections, acute otitis media, sinusitis, urinary tract infections, and skin/soft tissue infections.</p>",
            "moa": "<p>Amoxycillin inhibits bacterial cell wall synthesis while Clavulanic Acid inactivates beta-lactamase enzymes.</p>",
            "dosage": "<p>One tablet twice daily at the start of a meal, or as directed by the physician.</p>",
            "side_effects": "<p>Nausea, diarrhea, mild rash. Discontinue if hypersensitivity occurs.</p>",
            "storage": "Store in a cool, dry place below 25°C.",
        },
        {
            "brand_name": "Welcef-O",
            "tagline": "Synergistic dual therapy for enteric & respiratory infections",
            "cat": "antibiotics", "form": "tablet", "pack": "alu-alu-strip",
            "pack_size": "10 x 10 Alu-Alu Strip",
            "comps": [("Cefixime", 200, "mg"), ("Ofloxacin", 200, "mg")],
            "rx": "rx_schedule_h", "hsn": "30042099", "mrp": 195.00,
            "featured": True, "new_launch": True, "color": (11, 110, 79),
            "indications": "<p>Typhoid fever, complicated urinary tract infections, and community-acquired respiratory infections.</p>",
            "moa": "<p>Cefixime disrupts bacterial cell wall synthesis; Ofloxacin inhibits bacterial DNA gyrase.</p>",
            "dosage": "<p>One tablet twice daily for 5–7 days as prescribed.</p>",
            "side_effects": "<p>GI upset, headache, mild photosensitivity.</p>",
            "storage": "Store below 30°C away from moisture.",
        },
        {
            "brand_name": "Weltel-AM",
            "tagline": "24-hour blood pressure control with dual protection",
            "cat": "cardiac-diabetic", "form": "tablet", "pack": "alu-alu-strip",
            "pack_size": "10 x 15 Alu-Alu Strip",
            "comps": [("Telmisartan", 40, "mg"), ("Amlodipine", 5, "mg")],
            "rx": "rx_schedule_h", "hsn": "30049099", "mrp": 162.00,
            "featured": True, "new_launch": False, "color": (15, 45, 74),
            "indications": "<p>Essential hypertension in adults not adequately controlled on monotherapy.</p>",
            "moa": "<p>Telmisartan blocks AT1 angiotensin II receptors; Amlodipine is a dihydropyridine calcium channel blocker.</p>",
            "dosage": "<p>One tablet once daily with or without food.</p>",
            "side_effects": "<p>Peripheral edema, dizziness, mild fatigue.</p>",
            "storage": "Store below 25°C in original blister.",
        },
        {
            "brand_name": "Welmet-G2",
            "tagline": "Balanced glycemic control for Type 2 Diabetes",
            "cat": "cardiac-diabetic", "form": "tablet", "pack": "blister-pack",
            "pack_size": "10 x 10 Blister Strip",
            "comps": [("Metformin", 500, "mg"), ("Glimepiride", 2, "mg")],
            "rx": "rx_schedule_h", "hsn": "30049099", "mrp": 118.00,
            "featured": False, "new_launch": False, "color": (11, 110, 79),
            "indications": "<p>Management of Type 2 Diabetes Mellitus alongside diet and exercise.</p>",
            "moa": "<p>Glimepiride stimulates pancreatic insulin secretion; Metformin decreases hepatic glucose production and improves insulin sensitivity.</p>",
            "dosage": "<p>One tablet once or twice daily with meals as directed.</p>",
            "side_effects": "<p>Hypoglycemia, mild GI discomfort.</p>",
            "storage": "Store in a dry place below 25°C.",
        },
        {
            "brand_name": "Welac-SP",
            "tagline": "Triple-action relief for pain, inflammation & edema",
            "cat": "pain-ortho", "form": "tablet", "pack": "alu-alu-strip",
            "pack_size": "10 x 10 Alu-Alu Strip",
            "comps": [("Aceclofenac", 100, "mg"), ("Paracetamol", 325, "mg"), ("Serratiopeptidase", 15, "mg")],
            "rx": "rx_schedule_h", "hsn": "30049099", "mrp": 132.00,
            "featured": True, "new_launch": False, "color": (15, 45, 74),
            "indications": "<p>Post-operative pain, dental pain, osteoarthritis, rheumatoid arthritis, and musculoskeletal trauma.</p>",
            "moa": "<p>Aceclofenac and Paracetamol inhibit prostaglandin synthesis; Serratiopeptidase breaks down inflammatory exudates.</p>",
            "dosage": "<p>One tablet twice daily after food.</p>",
            "side_effects": "<p>Gastric irritation, nausea, heartburn.</p>",
            "storage": "Store below 25°C protected from moisture.",
        },
        {
            "brand_name": "Welmont-LC",
            "tagline": "Once-daily relief from allergic rhinitis & asthma",
            "cat": "respiratory", "form": "tablet", "pack": "alu-alu-strip",
            "pack_size": "10 x 10 Alu-Alu Strip",
            "comps": [("Montelukast", 10, "mg"), ("Levocetirizine", 5, "mg")],
            "rx": "rx_schedule_h", "hsn": "30049099", "mrp": 154.00,
            "featured": False, "new_launch": True, "color": (11, 110, 79),
            "indications": "<p>Seasonal and perennial allergic rhinitis, chronic idiopathic urticaria, and mild persistent asthma prophylaxis.</p>",
            "moa": "<p>Montelukast is a leukotriene receptor antagonist; Levocetirizine is a selective H1-receptor antagonist.</p>",
            "dosage": "<p>One tablet once daily in the evening.</p>",
            "side_effects": "<p>Mild drowsiness, dry mouth, headache.</p>",
            "storage": "Store below 25°C away from light.",
        },
        {
            "brand_name": "Welvit-D3 60K",
            "tagline": "High-potency Vitamin D3 for bone & immune strength",
            "cat": "nutraceuticals", "form": "capsule", "pack": "blister-pack",
            "pack_size": "10 x 4 Softgel Blister",
            "comps": [("Cholecalciferol", 60000, "IU")],
            "rx": "nutraceutical", "hsn": "21069099", "mrp": 135.00,
            "featured": True, "new_launch": True, "color": (217, 119, 6),
            "indications": "<p>Vitamin D deficiency, osteoporosis adjunct, and calcium absorption support.</p>",
            "moa": "<p>Cholecalciferol is converted to calcitriol, regulating calcium and phosphate homeostasis.</p>",
            "dosage": "<p>One softgel capsule once weekly for 8 weeks, or as directed.</p>",
            "side_effects": "<p>Well tolerated at recommended doses.</p>",
            "storage": "Store in a cool, dry place below 25°C.",
        },
        {
            "brand_name": "Welkof-AX Syrup",
            "tagline": "Mucolytic & bronchodilator cough relief",
            "cat": "respiratory", "form": "syrup", "pack": "pet-bottle",
            "pack_size": "100 ml PET Bottle with Measuring Cap",
            "comps": [("Ambroxol", 30, "mg/5ml")],
            "rx": "otc", "hsn": "30049099", "mrp": 98.00,
            "featured": False, "new_launch": False, "color": (11, 110, 79),
            "indications": "<p>Productive cough associated with bronchitis, bronchial asthma, and viscous mucus.</p>",
            "moa": "<p>Ambroxol stimulates surfactant production and reduces mucus viscosity for easier expectoration.</p>",
            "dosage": "<p>Adults: 10 ml twice or thrice daily; Children: as directed by pediatrician.</p>",
            "side_effects": "<p>Mild nausea or taste disturbance.</p>",
            "storage": "Store below 25°C. Shake well before use.",
        },
        {
            "brand_name": "Welped-D3 Drops",
            "tagline": "Pediatric Vitamin D3 oral drops for infants",
            "cat": "pediatric-syrups", "form": "drops", "pack": "dropper-bottle",
            "pack_size": "30 ml Bottle with Calibrated Dropper",
            "comps": [("Cholecalciferol", 400, "IU")],
            "rx": "nutraceutical", "hsn": "30045090", "mrp": 88.00,
            "featured": False, "new_launch": True, "color": (15, 45, 74),
            "indications": "<p>Routine Vitamin D3 supplementation in breastfed infants and growing children.</p>",
            "moa": "<p>Supports skeletal mineralization and healthy immune development in infancy.</p>",
            "dosage": "<p>0.5 ml to 1 ml daily, or as directed by the pediatrician.</p>",
            "side_effects": "<p>None at recommended pediatric doses.</p>",
            "storage": "Store below 25°C protected from direct sunlight.",
        },
        {
            "brand_name": "Welderm-LC Cream",
            "tagline": "Potent topical antifungal for dermal mycoses",
            "cat": "dermatology", "form": "ointment", "pack": "laminated-tube",
            "pack_size": "30 g Laminated Tube",
            "comps": [("Luliconazole", 1, "%")],
            "rx": "rx_other", "hsn": "30049099", "mrp": 165.00,
            "featured": False, "new_launch": True, "color": (11, 110, 79),
            "indications": "<p>Tinea pedis, tinea cruris, and tinea corporis caused by dermatophytes.</p>",
            "moa": "<p>Inhibits fungal lanosterol 14-alpha-demethylase, disrupting ergosterol biosynthesis.</p>",
            "dosage": "<p>Apply a thin layer once daily to the affected area for 1–2 weeks.</p>",
            "side_effects": "<p>Mild local erythema or stinging at application site.</p>",
            "storage": "Store below 25°C. Do not freeze.",
        },
        {
            "brand_name": "Welnerve-PG Injection",
            "tagline": "Neurotropic Vitamin B12 injectable support",
            "cat": "pain-ortho", "form": "injection", "pack": "glass-vial",
            "pack_size": "2 ml Ampoule / Tray of 5",
            "comps": [("Methylcobalamin", 1500, "mcg")],
            "rx": "rx_schedule_h", "hsn": "30045090", "mrp": 95.00,
            "featured": False, "new_launch": False, "color": (15, 45, 74),
            "indications": "<p>Peripheral neuropathy, diabetic neuropathy, and megaloblastic anemia.</p>",
            "moa": "<p>Methylcobalamin acts as a coenzyme in myelin sheath synthesis and neuronal regeneration.</p>",
            "dosage": "<p>1500 mcg IM/IV three times a week or as directed by the physician.</p>",
            "side_effects": "<p>Mild pain at injection site.</p>",
            "storage": "Store below 25°C protected from light.",
        },
    ]

    created_meds = []
    for spec in med_specs:
        slug = slugify(spec["brand_name"])
        med = Medicine(
            brand_name=spec["brand_name"],
            slug=slug,
            tagline=spec["tagline"],
            category_id=cats[spec["cat"]].id,
            dosage_form_id=forms[spec["form"]].id,
            packaging_type_id=packs[spec["pack"]].id,
            pack_size=spec["pack_size"],
            indications=spec["indications"],
            mechanism_of_action=spec["moa"],
            dosage_administration=spec["dosage"],
            side_effects=spec["side_effects"],
            storage_conditions=spec["storage"],
            shelf_life_months=24,
            rx_schedule=spec["rx"],
            hsn_code=spec["hsn"],
            mrp=spec["mrp"],
            show_mrp_public=False,
            is_featured=spec["featured"],
            is_new_launch=spec["new_launch"],
            regulatory_signoff=True,
            status="published",
            published_at=datetime.now(timezone.utc),
            created_by=catalog_mgr.id,
            updated_by=catalog_mgr.id,
        )
        db.add(med)
        db.flush()

        for idx, (sname, strength, unit) in enumerate(spec["comps"]):
            comp = MedicineComposition(
                medicine_id=med.id,
                salt_id=salts[sname].id,
                strength=strength,
                unit=unit,
                sort_order=idx,
            )
            comp.salt = salts[sname]
            med.compositions.append(comp)

        med.composition_summary = build_composition_summary(med.compositions)

        orig, lg, md, sm = _create_product_packaging_webp(
            slug, spec["brand_name"], med.composition_summary, forms[spec["form"]].name, spec["color"]
        )
        db.add(MedicineImage(
            medicine_id=med.id,
            url_original=orig,
            url_webp_lg=lg,
            url_webp_md=md,
            url_webp_sm=sm,
            alt_text=f"{spec['brand_name']} {forms[spec['form']].name} packaging",
            role="carton",
            is_primary=True,
            sort_order=0,
        ))
        created_meds.append(med)

    db.flush()

    # 7. Reviews (approved + pending)
    revs = [
        Review(
            medicine_id=created_meds[0].id,
            reviewer_name="Dr. Vikramaditya Rao",
            reviewer_role="doctor",
            city="Hyderabad",
            license_ref="TSMC-48291",
            rating=5,
            title="Consistent acid suppression in GERD patients",
            comment="Alu-Alu blister integrity is excellent and patient compliance with once-daily dosing has been very reliable.",
            status="approved",
            verification="verified_doctor",
        ),
        Review(
            medicine_id=created_meds[0].id,
            reviewer_name="Mehta Medical Agencies",
            reviewer_role="distributor",
            city="Jaipur",
            rating=5,
            title="Fast moving gastro SKU",
            comment="Good margins and zero transit damage on cartons. Regular repeat orders from local chemists.",
            status="approved",
            verification="verified_partner",
        ),
        Review(
            medicine_id=created_meds[1].id,
            reviewer_name="Dr. Sneha Deshmukh",
            reviewer_role="doctor",
            city="Pune",
            license_ref="MMC-99104",
            rating=4,
            title="Reliable bioequivalence",
            comment="Well-tolerated in adult respiratory infections when taken with meals.",
            status="approved",
            verification="verified_doctor",
        ),
        Review(
            medicine_id=created_meds[2].id,
            reviewer_name="Sanjay Pharmacy",
            reviewer_role="chemist",
            city="Lucknow",
            rating=5,
            title="High doctor prescription demand",
            comment="Requested more stock for our district depot.",
            status="pending",
            verification="none",
        ),
    ]
    db.add_all(revs)
    db.flush()
    for m in created_meds[:3]:
        recalculate_medicine_rating(db, m.id)

    # 8. Sample Leads
    leads = [
        Lead(
            source="agency_application", status="new",
            name="Ramesh Agrawal", firm_name="Agrawal Pharma Distributors",
            phone="9826011223", state="Madhya Pradesh", district="Indore", city="Indore",
            drug_license_status="have", drug_license_no="MP-IND-20B-4412",
            gst_status="have", gst_no="23AABCA1234F1Z5",
            message="Interested in exclusive district distributorship for Gastro & Cardiac range.",
            consent_given=True,
        ),
        Lead(
            source="product_quote", status="contacted",
            name="Suresh Patel", firm_name="Patel Medicos",
            phone="9825099887", state="Gujarat", district="Ahmedabad", city="Ahmedabad",
            medicine_id=created_meds[0].id,
            message="Please share wholesale PTR/PTS quotation for 500 boxes of Welpan-DSR.",
            consent_given=True, assigned_to=sales_exec.id,
        ),
        Lead(
            source="rate_list_download", status="samples_sent",
            name="Karanvir Singh", firm_name="Punjab Healthcare Depot",
            phone="9814055443", state="Punjab", district="Ludhiana", city="Ludhiana",
            consent_given=True, assigned_to=sales_exec.id,
        ),
    ]
    for ld in leads:
        db.add(ld)
        db.flush()
        db.add(LeadStatusHistory(lead_id=ld.id, from_status=None, to_status=ld.status))

    # 9. Master Rate List PDF
    pdf_url = _create_sample_rate_list_pdf()
    db.add(Document(
        kind="rate_list",
        title="Wellsun India Master B2B Rate List 2026",
        file_url=pdf_url,
        version_label="Q4-2026",
        is_current=True,
        uploaded_by=super_admin.id,
    ))

    # 10. Certifications
    db.add_all([
        Certification(name="WHO-GMP Certified", valid_until=date(2028, 12, 31), sort_order=1, is_active=True),
        Certification(name="ISO 9001:2015", valid_until=date(2028, 6, 30), sort_order=2, is_active=True),
        Certification(name="DCGI Approved Formulations", valid_until=date(2029, 3, 31), sort_order=3, is_active=True),
    ])

    # 11. Banners
    db.add(Banner(
        title="Quality Medicines. Trusted Partnerships.",
        subtitle="WHO-GMP & ISO 9001:2015 certified formulations across 8+ therapeutic divisions.",
        image_desktop="/uploads/medicines/welpan-dsr/welpan-dsr_lg.webp",
        cta_label="Explore Catalog",
        cta_url="/products",
        sort_order=1,
        is_active=True,
    ))

    # 12. Site Settings
    db.add_all([
        SiteSetting(key="whatsapp_number", value={"number": "919876543210"}),
        SiteSetting(key="disclaimer_text", value={
            "text": "Information provided is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only."
        }),
        SiteSetting(key="adr_contact", value={
            "email": "pv@wellsun.in",
            "phone": "+91-11-4000-2200",
            "officer": "Dr. Ananya Sharma (Pharmacovigilance Officer)",
        }),
        SiteSetting(key="footer_address", value={
            "company": "Wellsun India Pvt. Ltd.",
            "address": "Plot 42, Pharma Industrial Estate, Phase-II, Baddi / New Delhi, India",
            "email": "info@wellsun.in",
            "phone": "+91-98765-43210",
        }),
        SiteSetting(key="public_stats", value={"formulations": 250, "divisions": 12, "distributors": 40}),
        SiteSetting(key="notification_emails", value={"emails": ["sales@wellsun.in"]}),
    ])

    db.commit()
