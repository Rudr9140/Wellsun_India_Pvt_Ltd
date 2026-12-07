# Wellsun India Pvt. Ltd. — Dual-Sided Web Platform
## Design, UX, UI, Schema & Implementation Plan (v2.0 Final)

| | |
|---|---|
| **Client** | Wellsun India Pvt. Ltd. (Pharmaceuticals & Healthcare) |
| **Scope** | Side A: Public Portal (clients, doctors, agencies) · Side B: Admin / Catalog CMS |
| **Based on** | PRD v2.0 (Dual-Sided Architecture) |
| **Delivery window** | 7 weeks (4 phases) + 2-week hypercare |

---

## 1. Product Vision & Success Metrics

**Vision:** A trustworthy, fast, compliance-safe pharma catalog that converts medical agencies and distributors into B2B partners, and lets Wellsun staff publish medicines without developer help.

| Goal | Metric | Target (90 days post-launch) |
|---|---|---|
| Staff independence | Medicines published without dev help | 100% |
| Lead generation | Agency + quote + PDF leads / month | Baseline + 40% growth |
| Discoverability | Organic sessions on PDP pages | Indexed 100% of live medicines |
| Performance | Mobile LCP on 4G | < 1.8 s |
| Data quality | Medicines with complete composition + ≥2 images | ≥ 95% |
| Moderation | Median review approval time | < 48 h |

**Primary personas**

| Persona | Needs | Key journey |
|---|---|---|
| **Doctor / HCP** | Exact composition, indications, mechanism, tolerability | Search salt → PDP → read specs → leave review |
| **Chemist / Distributor** | Pack size, packaging, rate list, margins | Browse → quote request / rate-list download |
| **Aspiring Agency Partner** | Territory rights, support kit, application | Home spotlight → apply form → WhatsApp follow-up |
| **Catalog Manager (staff)** | Fast, error-proof publishing | Add medicine → images → preview → publish |
| **Sales Executive (staff)** | Lead triage and follow-up | Dashboard → lead → WhatsApp → status update |
| **Super Admin** | Control, audit, users | Manage roles, settings, audit logs |

---

## 2. Information Architecture

### 2.1 Public Portal sitemap (Side A)

```
/                         Home
/products                 Catalog (filters, search, sort)
/products/[slug]          Medicine detail page (PDP)
/categories/[slug]        Therapeutic segment landing (SEO)
/become-an-agency         Agency / distributorship + application form
/rate-list                Lead-gated Master PDF download
/about                    Company, certifications, manufacturing
/quality                  WHO-GMP, ISO, DCGI documents
/contact                  Contact, map, WhatsApp, enquiry
/pharmacovigilance        ADR reporting contact
/privacy · /terms · /disclaimer
/sitemap.xml · /robots.txt
```

### 2.2 Admin Portal sitemap (Side B)

```
/admin/login
/admin                          Dashboard
/admin/medicines                Inventory table
/admin/medicines/new            Post New Medicine
/admin/medicines/[id]/edit
/admin/medicines/import         Bulk CSV/Excel importer + image assignment
/admin/categories               Therapeutic categories, dosage forms, packaging types
/admin/reviews                  Moderation queue (Pending / Approved / Rejected)
/admin/leads                    Lead CRM pipeline
/admin/leads/[id]               Lead detail, notes, WhatsApp
/admin/content/banners          Homepage banners
/admin/content/certifications   Certificates
/admin/content/documents        Master Rate List PDF manager
/admin/users                    Users & roles (Super Admin only)
/admin/audit-log                Change history (Super Admin only)
/admin/settings                 Site settings, disclaimers, WhatsApp number
```

---

## 3. Design System

### 3.1 Brand direction
Clinical, calm, credible. Think "trusted pharma manufacturer": lots of white space, restrained color, strong typographic hierarchy, zero gimmicks.

### 3.2 Design tokens

| Token | Value (proposed) | Use |
|---|---|---|
| `--brand-primary` | `#0B6E4F` (deep medical green) | CTAs, links, active states |
| `--brand-secondary` | `#0F2D4A` (navy) | Headings, footer, admin sidebar |
| `--accent` | `#F5A524` (amber) | New Launch badges, highlights |
| `--success` / `--warning` / `--danger` | `#16A34A` / `#D97706` / `#DC2626` | Status chips, validation |
| `--surface` / `--surface-alt` | `#FFFFFF` / `#F4F7F6` | Cards, sections |
| `--text` / `--text-muted` | `#111827` / `#5B6570` | Body copy |
| Radius | 8 px cards, 999 px chips | |
| Spacing scale | 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 | |
| Shadow | `0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.05)` | Cards |

**Typography:** Headings — *Poppins* or *Plus Jakarta Sans* (600/700); Body — *Inter* (400/500); Admin data tables — Inter 14 px. Base 16 px, scale 1.2.

**Iconography:** Lucide icon set; custom dosage-form icons (tablet, capsule, syrup bottle, vial/injection, ointment tube).

**Accessibility:** WCAG 2.1 AA contrast, visible focus rings, keyboard-operable gallery/filters, alt text on every packaging image, `prefers-reduced-motion` respected.

### 3.3 Core component library

| Component | Variants / notes |
|---|---|
| Button | Primary, secondary, ghost, destructive; loading state |
| Search autocomplete | Debounced 200 ms; groups results: *Brands* · *Salts* · *Categories* |
| Medicine card | Thumbnail, brand, composition summary, dosage chip, pack size, rating, 2 actions |
| Filter panel | Desktop sidebar; mobile bottom-sheet with "Apply" and active chips |
| Badge | New Launch, Rx, Schedule H, OTC, Nutraceutical, Verified Doctor, Verified Partner |
| Image gallery | Thumbnails + zoom lightbox (pinch on mobile) |
| Spec table | Two-column definition list, collapsible on mobile |
| Review card | Name, role badge, city, stars, verified flag, date |
| Drawer / Modal | Inquiry drawer (right on desktop, full-screen on mobile) |
| Form fields | Inline validation, Indian phone format, GST/State/District dependent selects |
| Toast / banners | Success, error; disclaimer banner |
| Admin: data table | Sticky header, bulk select, column filters, row actions |
| Admin: repeater | Composition rows with drag handle |
| Admin: uploader | Drag-drop, progress, reorder, primary star |
| Admin: stepper/tabs | Medicine form tabs with completion indicators |

---

## 4. UX Plan — Side A: Public Portal

### 4.1 Key user flows

**Flow 1 — Find a medicine (Doctor/Chemist)**
1. Land on Home → type in hero search (brand or salt).
2. Autocomplete shows grouped suggestions → select.
3. PDP loads with gallery, specs, reviews.
4. CTA: "Request Wholesale Quote / Sample" (drawer, medicine pre-filled).

**Flow 2 — Browse by segment**
Home segment card → `/products?category=gastro` → apply dosage/packaging filters → open PDP.

**Flow 3 — Become an agency partner**
Home spotlight → `/become-an-agency` → short form (Firm, Contact, Phone, State/District, Drug License, GST) → success screen with "Chat on WhatsApp" → lead created, sales notified.

**Flow 4 — Download Rate List**
`/rate-list` → Name + City + Phone → OTP optional (phase 2) → instant download + lead logged.

**Flow 5 — Submit review**
PDP → "Write a review" → role, name, city, optional license no., rating, comment → "Submitted for verification" → status Pending until approved.

### 4.2 Page wireframes (low-fidelity)

**Home**
```
┌──────────────────────────────────────────────────────────┐
│ Logo   Products  Agency  Quality  About  Contact [Rate List]│
├──────────────────────────────────────────────────────────┤
│  HERO: "Quality Medicines. Trusted Partnerships."          │
│  [ 🔍 Search brand or salt…                    ]           │
│  (Become an Agency Partner)  (Download Rate List)          │
├──────────────────────────────────────────────────────────┤
│ WHO-GMP · ISO 9001:2015 · DCGI    | 250+ Formulations |    │
│                                   | 12 Divisions | 40 Dist.│
├──────────────────────────────────────────────────────────┤
│ Therapeutic segments (icon cards, 4-col grid)              │
│ Dosage forms strip (Tablets · Capsules · Syrups · Inj. …)  │
├──────────────────────────────────────────────────────────┤
│ New Launches carousel                                      │
├──────────────────────────────────────────────────────────┤
│ Agency spotlight: Territory rights · Support kit · CTA     │
├──────────────────────────────────────────────────────────┤
│ Certifications · Footer (ADR contact, disclaimer)    [WA]  │
└──────────────────────────────────────────────────────────┘
```

**Catalog (`/products`)**
```
Desktop                                     Mobile
┌────────────┬────────────────────────┐     ┌────────────────┐
│ Filters    │ Sort ▾   42 results    │     │ Search  [Filter]│
│ Category   │ ┌────┐ ┌────┐ ┌────┐   │     │ chips: Gastro ✕ │
│ Dosage     │ │card│ │card│ │card│   │     │ ┌────────────┐ │
│ Packaging  │ └────┘ └────┘ └────┘   │     │ │   card     │ │
│ [Clear]    │ Pagination / Load more │     │ └────────────┘ │
└────────────┴────────────────────────┘     └────────────────┘
```

**Medicine Detail Page (PDP)**
```
┌─────────────────────────────────────────────────────────┐
│ Breadcrumb: Home › Gastro › Welpan-DSR                  │
├───────────────────────┬─────────────────────────────────┤
│ Gallery (zoom)        │ Brand name + tagline  [Rx][New] │
│ ▢ ▢ ▢ thumbnails      │ Composition (strengths)         │
│                       │ Dosage form · Pack size         │
│                       │ ★★★★☆ 4.3 (18)                  │
│                       │ [Request Quote / Sample]        │
├───────────────────────┴─────────────────────────────────┤
│ Tabs: Specification | Indications | Mechanism | Storage │
├─────────────────────────────────────────────────────────┤
│ Reviews: Doctors (n) | Agencies/Chemists (n) [Write]    │
├─────────────────────────────────────────────────────────┤
│ Related medicines                                       │
│ Statutory disclaimer (always visible)                   │
└─────────────────────────────────────────────────────────┘
 Mobile: sticky bottom bar [Quote] [WhatsApp]
```

### 4.3 UX rules
- **Search first:** hero search and header search on every page; recent searches stored locally.
- **Zero dead ends:** empty search → suggest nearby salts/categories + "Ask us on WhatsApp".
- **Forms minimal:** max 6 fields visible; progressive disclosure for optional fields; auto-save in sessionStorage.
- **Trust everywhere:** badges, verified reviews, disclaimer near any clinical claim.
- **Mobile-first:** filters in bottom-sheet; sticky CTA; thumb-reachable actions; 44 px tap targets.
- **Performance UX:** skeleton loaders, lazy-loaded images with blur placeholder, no layout shift (fixed aspect ratios).
- **Language:** English at launch; i18n-ready (Hindi phase 2).

---

## 5. UX Plan — Side B: Admin Portal

### 5.1 Principles
1. **Non-technical-first:** plain labels, inline help, no jargon.
2. **Prevent errors:** required-field markers, duplicate-slug checks, unit dropdowns, preview before publish.
3. **Speed:** keyboard shortcuts, duplicate medicine, bulk actions, autosave drafts.
4. **Safety:** confirm destructive actions, soft-delete, audit trail.

### 5.2 Dashboard
```
┌────────┬──────────────────────────────────────────────┐
│ Sidebar│ Good morning, <name>        [+ Post Medicine]│
│ ▸ Dash │ ┌────────┐┌────────┐┌────────┐┌────────┐    │
│ ▸ Meds │ │ Live   ││ New    ││ Pending││ PDF    │    │
│ ▸ Revs │ │ Meds   ││ Leads  ││ Reviews││ Downl. │    │
│ ▸ Leads│ └────────┘└────────┘└────────┘└────────┘    │
│ ▸ Cont.│ Quick actions: Upload Rate List · Review Leads│
│ ▸ Users│ Recent leads table · Pending reviews list    │
│ ▸ Sett.│ Leads trend (30 days) sparkline              │
└────────┴──────────────────────────────────────────────┘
```

### 5.3 "Post New Medicine" form (tabbed, autosave)

| Tab | Fields | Validation |
|---|---|---|
| **1. Identity** | Brand name*, slug (auto, editable), tagline, category* (+quick-create), dosage form*, Featured, New Launch | Unique brand+strength; slug unique |
| **2. Composition** | Repeater rows: Salt* · Strength* · Unit* (mg/ml/IU/mcg/%) | ≥1 row; salt autocompletes from master list |
| **3. Clinical** | Rich text: Key properties/USP, Indications, Mechanism of action, Dosage & administration, Side effects/contraindications | Indications required |
| **4. Packaging & Commercial** | Pack size*, packaging type*, HSN, MRP (+ "show publicly" toggle), schedule tag* (Rx / Sch. H / OTC / Nutraceutical), storage, shelf life | Schedule required |
| **5. Images** | Up to 5, drag-reorder, set primary, alt text, role (Carton/Strip/Close-up) | ≥1 image to publish; auto WebP |
| **6. Review & Publish** | Completion checklist, **Save Draft · Preview on Live Site · Publish** | Blocks publish if checklist incomplete |

Sticky footer: `Save draft` · `Preview` · `Publish`. Unsaved-changes guard. Completion % shown on each tab.

### 5.4 Inventory table
Columns: thumbnail · brand · composition · category · form · status · updated · actions.
Row actions: Edit · Duplicate · Hide/Unpublish · Mark New Launch · Archive.
Bulk actions: change category, unpublish, export.

### 5.5 Bulk importer flow
1. Download sample template → fill → upload.
2. **Validation preview** (row-level errors/warnings highlighted; nothing written yet).
3. Choose: *Create new only* / *Update existing (match by slug)*.
4. Commit → progress → downloadable error report.
5. **Bulk image assignment**: upload a ZIP/multiple files named `<slug>-1.jpg` → auto-match; unmatched shown for manual mapping.

### 5.6 Review moderation
Tabs: Pending · Approved · Rejected. Split view (list left, detail right). Actions: Approve, Approve as **Verified Doctor** / **Verified Partner**, Reject (with reason), Edit-to-redact (profanity/medical-claim removal), Delete.

### 5.7 Lead CRM
- Kanban + table toggle; stages: **New → Contacted → Samples Sent → Agency Appointed → Closed (Won/Lost)**.
- Lead detail: source (agency form / quote / rate-list), medicine interest, contact, district, license/GST, timeline, internal notes, assignee, **Reply on WhatsApp** (pre-filled), export CSV/Excel.
- Filters: source, state/district, status, date, assignee.
- New-lead notification: email + optional WhatsApp/Slack webhook to sales.

---

## 6. Database Schema (PostgreSQL)

### 6.1 Entity relationship overview

```
users ─┬─< audit_logs
       └─< lead_notes >─ leads ─< lead_status_history
                          │ └──(optional) medicine_id
categories ─< medicines >─< medicine_compositions >─ salts
dosage_forms ─< medicines
packaging_types ─< medicines
medicines ─< medicine_images
medicines ─< reviews
documents (rate list PDFs) ─< document_downloads >─ leads
banners · certifications · site_settings · import_jobs
```

### 6.2 DDL

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ENUMS
CREATE TYPE user_role        AS ENUM ('super_admin','catalog_manager','sales_executive');
CREATE TYPE publish_status   AS ENUM ('draft','published','unpublished','archived');
CREATE TYPE rx_schedule      AS ENUM ('rx_schedule_h','rx_other','otc','nutraceutical');
CREATE TYPE review_status    AS ENUM ('pending','approved','rejected');
CREATE TYPE reviewer_role    AS ENUM ('doctor','chemist','distributor','customer');
CREATE TYPE verification     AS ENUM ('none','verified_doctor','verified_partner');
CREATE TYPE lead_source      AS ENUM ('agency_application','product_quote','rate_list_download','contact_form','whatsapp');
CREATE TYPE lead_status      AS ENUM ('new','contacted','samples_sent','agency_appointed','closed_won','closed_lost');
CREATE TYPE image_role       AS ENUM ('carton','strip_bottle','closeup','other');
CREATE TYPE import_status    AS ENUM ('validating','validated','committing','completed','failed');

-- USERS & AUTH
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           CITEXT UNIQUE NOT NULL,
  full_name       TEXT NOT NULL,
  password_hash   TEXT NOT NULL,
  role            user_role NOT NULL,
  totp_secret     TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_hash  TEXT NOT NULL,
  ip            INET,
  user_agent    TEXT,
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- MASTER DATA
CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  name        TEXT UNIQUE NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  icon        TEXT,
  description TEXT,
  sort_order  INT NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE dosage_forms (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,         -- Tablet, Capsule, Syrup, Injection, Ointment...
  slug TEXT UNIQUE NOT NULL,
  icon TEXT
);

CREATE TABLE packaging_types (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,         -- Alu-Alu, Blister, Glass Bottle, PET Bottle, Vial, Tube
  slug TEXT UNIQUE NOT NULL
);

CREATE TABLE salts (
  id    SERIAL PRIMARY KEY,
  name  TEXT UNIQUE NOT NULL,        -- Pantoprazole, Domperidone...
  slug  TEXT UNIQUE NOT NULL
);
CREATE INDEX idx_salts_trgm ON salts USING gin (name gin_trgm_ops);

-- MEDICINES
CREATE TABLE medicines (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name         TEXT NOT NULL,
  slug               TEXT UNIQUE NOT NULL,
  tagline            TEXT,
  category_id        INT NOT NULL REFERENCES categories(id),
  dosage_form_id     INT NOT NULL REFERENCES dosage_forms(id),
  packaging_type_id  INT REFERENCES packaging_types(id),
  pack_size          TEXT NOT NULL,                 -- "10 x 10 Alu-Alu Strip"
  composition_summary TEXT NOT NULL,                -- denormalised, auto-built from compositions
  key_properties     TEXT,                          -- sanitised HTML
  indications        TEXT,
  mechanism_of_action TEXT,
  dosage_administration TEXT,
  side_effects       TEXT,
  contraindications  TEXT,
  storage_conditions TEXT,
  shelf_life_months  INT,
  rx_schedule        rx_schedule NOT NULL,
  hsn_code           TEXT,
  mrp                NUMERIC(10,2),
  show_mrp_public    BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured        BOOLEAN NOT NULL DEFAULT FALSE,
  is_new_launch      BOOLEAN NOT NULL DEFAULT FALSE,
  status             publish_status NOT NULL DEFAULT 'draft',
  published_at       TIMESTAMPTZ,
  avg_rating         NUMERIC(2,1) NOT NULL DEFAULT 0,
  review_count       INT NOT NULL DEFAULT 0,
  seo_title          TEXT,
  seo_description    TEXT,
  search_vector      TSVECTOR,
  created_by         UUID REFERENCES users(id),
  updated_by         UUID REFERENCES users(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at         TIMESTAMPTZ                  -- soft delete
);
CREATE INDEX idx_med_status_cat   ON medicines (status, category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_med_form_pack    ON medicines (dosage_form_id, packaging_type_id);
CREATE INDEX idx_med_new          ON medicines (published_at DESC) WHERE status='published';
CREATE INDEX idx_med_search       ON medicines USING gin (search_vector);
CREATE INDEX idx_med_brand_trgm   ON medicines USING gin (brand_name gin_trgm_ops);

CREATE TABLE medicine_compositions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id  UUID NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  salt_id      INT  NOT NULL REFERENCES salts(id),
  strength     NUMERIC(10,3) NOT NULL,
  unit         TEXT NOT NULL CHECK (unit IN ('mg','g','mcg','ml','IU','%','mg/ml','mg/5ml')),
  sort_order   INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_comp_med  ON medicine_compositions (medicine_id);
CREATE INDEX idx_comp_salt ON medicine_compositions (salt_id);

CREATE TABLE medicine_images (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id  UUID NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  url_original TEXT NOT NULL,
  url_webp_lg  TEXT NOT NULL,       -- 1200px
  url_webp_md  TEXT NOT NULL,       -- 600px
  url_webp_sm  TEXT NOT NULL,       -- 300px thumb
  blur_hash    TEXT,
  alt_text     TEXT,
  role         image_role NOT NULL DEFAULT 'other',
  is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   INT NOT NULL DEFAULT 0,
  CONSTRAINT max_images CHECK (sort_order BETWEEN 0 AND 4)
);
CREATE UNIQUE INDEX uq_primary_image ON medicine_images (medicine_id) WHERE is_primary;

-- search_vector trigger (brand A, salts B, indications C)
CREATE FUNCTION medicines_search_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', coalesce(NEW.brand_name,'')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.composition_summary,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.indications,'')), 'C');
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_med_search BEFORE INSERT OR UPDATE ON medicines
FOR EACH ROW EXECUTE FUNCTION medicines_search_update();

-- REVIEWS
CREATE TABLE reviews (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id      UUID NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  reviewer_name    TEXT NOT NULL,
  reviewer_role    reviewer_role NOT NULL,
  city             TEXT NOT NULL,
  license_ref      TEXT,
  rating           SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title            TEXT,
  comment          TEXT NOT NULL,
  status           review_status NOT NULL DEFAULT 'pending',
  verification     verification NOT NULL DEFAULT 'none',
  rejection_reason TEXT,
  moderated_by     UUID REFERENCES users(id),
  moderated_at     TIMESTAMPTZ,
  submitter_ip     INET,
  recaptcha_score  NUMERIC(3,2),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reviews_med_status ON reviews (medicine_id, status);
CREATE INDEX idx_reviews_queue      ON reviews (status, created_at);

-- LEADS / CRM
CREATE TABLE leads (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source        lead_source NOT NULL,
  status        lead_status NOT NULL DEFAULT 'new',
  name          TEXT NOT NULL,
  firm_name     TEXT,
  phone         TEXT NOT NULL,
  whatsapp      TEXT,
  email         TEXT,
  state         TEXT,
  district      TEXT,
  city          TEXT,
  drug_license_status TEXT,           -- 'have' | 'applied' | 'none'
  drug_license_no     TEXT,
  gst_status    TEXT,
  gst_no        TEXT,
  medicine_id   UUID REFERENCES medicines(id) ON DELETE SET NULL,
  message       TEXT,
  page_url      TEXT,
  utm           JSONB,
  assigned_to   UUID REFERENCES users(id),
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_leads_status_created ON leads (status, created_at DESC);
CREATE INDEX idx_leads_source         ON leads (source);
CREATE INDEX idx_leads_geo            ON leads (state, district);
CREATE INDEX idx_leads_phone          ON leads (phone);

CREATE TABLE lead_notes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id    UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES users(id),
  note       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE lead_status_history (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id     UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  from_status lead_status,
  to_status   lead_status NOT NULL,
  changed_by  UUID REFERENCES users(id),
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CONTENT & DOCUMENTS
CREATE TABLE documents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind          TEXT NOT NULL CHECK (kind IN ('rate_list','product_manual','certificate')),
  title         TEXT NOT NULL,
  file_url      TEXT NOT NULL,
  version_label TEXT,
  is_current    BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by   UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_current_doc ON documents (kind) WHERE is_current AND kind IN ('rate_list','product_manual');

CREATE TABLE document_downloads (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents(id),
  lead_id     UUID REFERENCES leads(id),
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT, subtitle TEXT, image_desktop TEXT NOT NULL, image_mobile TEXT,
  cta_label TEXT, cta_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ
);

CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,                -- WHO-GMP, ISO 9001:2015, DCGI
  badge_url TEXT, certificate_file_url TEXT,
  valid_until DATE, sort_order INT NOT NULL DEFAULT 0, is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE site_settings (
  key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_by UUID REFERENCES users(id), updated_at TIMESTAMPTZ DEFAULT now()
);  -- whatsapp_number, disclaimer_text, adr_contact, footer_address, notification_emails

-- BULK IMPORT
CREATE TABLE import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES users(id),
  file_url TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('create_only','upsert')),
  status import_status NOT NULL DEFAULT 'validating',
  total_rows INT, ok_rows INT, error_rows INT,
  error_report_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), completed_at TIMESTAMPTZ
);

-- AUDIT
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,              -- 'medicine.publish', 'review.approve', 'lead.export'
  entity_type TEXT NOT NULL, entity_id TEXT,
  diff JSONB, ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_entity ON audit_logs (entity_type, entity_id, created_at DESC);
```

### 6.3 Data rules
- `composition_summary` is rebuilt server-side whenever compositions change (e.g., *"Pantoprazole 40 mg + Domperidone 30 mg"*).
- `avg_rating` and `review_count` recalculated on review approve/reject/delete (approved reviews only).
- Only one primary image per medicine; max 5 images enforced in API and DB.
- Hard deletes disabled for medicines and leads (soft delete / archive); PII purge process documented separately.
- Rich-text fields sanitised (allow-list) before storage and on render.

---

## 7. API Design (REST, FastAPI)

Base: `/api/v1`. Public routes are cached and rate-limited; admin routes require JWT in HttpOnly cookie + role guard.

### 7.1 Public

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/public/search/suggest?q=` | Autocomplete (brands, salts, categories) |
| GET | `/public/medicines?category=&form=&packaging=&sort=&page=` | Catalog listing |
| GET | `/public/medicines/{slug}` | PDP data incl. images, compositions, approved reviews |
| GET | `/public/categories` · `/dosage-forms` · `/packaging-types` | Filter options |
| GET | `/public/stats` | Home counters |
| GET | `/public/home` | Banners, certs, new launches |
| POST | `/public/reviews` | Submit review (reCAPTCHA, rate-limit) |
| POST | `/public/leads/agency` | Agency application |
| POST | `/public/leads/quote` | Product quote/sample request |
| POST | `/public/leads/rate-list` | Gate + returns signed download URL |
| GET | `/sitemap.xml` | Dynamic sitemap |

### 7.2 Admin

| Group | Endpoints |
|---|---|
| Auth | `POST /admin/auth/login`, `/2fa/verify`, `/refresh`, `/logout` |
| Dashboard | `GET /admin/dashboard/kpis` |
| Medicines | `GET/POST /admin/medicines`, `GET/PUT/DELETE /admin/medicines/{id}`, `POST /{id}/duplicate`, `POST /{id}/publish`, `POST /{id}/unpublish` |
| Images | `POST /admin/medicines/{id}/images` (presigned upload), `PATCH /images/reorder`, `PATCH /images/{id}/primary` |
| Import | `POST /admin/imports` (upload), `GET /imports/{id}`, `POST /imports/{id}/commit`, `GET /imports/template` |
| Master data | CRUD for categories, dosage forms, packaging types, salts |
| Reviews | `GET /admin/reviews?status=`, `POST /{id}/approve`, `/reject`, `PATCH /{id}` |
| Leads | `GET /admin/leads`, `PATCH /{id}/status`, `POST /{id}/notes`, `GET /export` |
| Content | `/admin/banners`, `/certifications`, `/documents`, `/settings` |
| Users | `/admin/users` (Super Admin) |
| Audit | `GET /admin/audit-logs` (Super Admin) |

### 7.3 Role–permission matrix

| Capability | Super Admin | Catalog Manager | Sales Executive |
|---|:--:|:--:|:--:|
| Create/edit/archive medicines | ✅ | ✅ | ❌ |
| Edit compositions | ✅ | ✅ | ❌ |
| Manage categories / master data | ✅ | ✅ | ❌ |
| Upload images / bulk import | ✅ | ✅ | ❌ |
| Moderate reviews | ✅ | ❌ | ✅ |
| View / export leads, update status | ✅ | ❌ (view-only optional) | ✅ |
| Delete leads | ✅ | ❌ | ❌ |
| Banners / PDFs / certificates | ✅ | ✅ (PDF + banners) | ❌ |
| Site settings, users, audit log | ✅ | ❌ | ❌ |

---

## 8. Technical Architecture

```
        Users ──► Cloudflare (WAF, CDN, DDoS) ──► Next.js (SSR/ISR, Vercel or VPS)
                                                         │
                                          ┌──────────────┴──────────────┐
                                          ▼                             ▼
                                   FastAPI (REST)                 Cloudflare R2 / S3
                                          │                       (images, PDFs via CDN)
                       ┌──────────────────┼──────────────────┐
                       ▼                  ▼                  ▼
                  PostgreSQL           Redis             Task queue (Celery/RQ)
                (managed, daily        (cache, rate      image → WebP, import jobs,
                 backups, PITR)         limits)          email/WhatsApp notifications
```

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js 14+ (App Router), TypeScript, Tailwind, shadcn/ui | ISR for PDP/catalog; SSR metadata & JSON-LD |
| Admin UI | Same Next.js app under `/admin` (separate layout, `noindex`) | Shared component library |
| Forms/State | React Hook Form + Zod; TanStack Query | |
| Rich text | TipTap | Sanitised output |
| Drag-drop | dnd-kit | Composition repeater, image reorder |
| Backend | FastAPI, SQLAlchemy 2, Alembic, Pydantic v2 | |
| DB | PostgreSQL 15+ (managed) | FTS + trigram |
| Cache | Redis | Search suggestions, rate limiting |
| Jobs | Celery/RQ | Image pipeline (Pillow/libvips), imports |
| Storage | Cloudflare R2 + CDN | Presigned uploads |
| Notifications | SMTP/SES; WhatsApp deep-links at launch (Cloud API later) | |
| Observability | Sentry, uptime monitor, structured logs | |
| CI/CD | GitHub Actions → staging → production | Migration checks, lint, tests |

**Search strategy:** Postgres full-text (`tsvector`) for ranking + `pg_trgm` for typo-tolerant brand/salt suggestions. Revisit Meilisearch/Typesense only if the catalog exceeds ~5,000 SKUs.

**SEO:** server-rendered PDPs, clean slugs, `Product`/`Drug` + `BreadcrumbList` JSON-LD, canonical URLs, auto-generated sitemap, OpenGraph images from primary packaging image.

---

## 9. Compliance, Security & Privacy

### 9.1 Indian pharma compliance (NFR-1)
- No cart, pricing checkout or payment gateway for Schedule H/Rx products. "Quote/sample request" only.
- Statutory disclaimer rendered on every PDP, rate-list page and footer: *"Information provided is for educational and B2B reference for Registered Medical Practitioners, Hospitals, and Licensed Pharmacies only."*
- No promotional claims of cure/guaranteed outcomes (Drugs & Magic Remedies Act); clinical text must be sourced from approved prescribing information — add an internal **"Regulatory sign-off" checkbox** before publish.
- Pharmacovigilance/ADR contact in footer and `/pharmacovigilance`.
- Reviews: no patient-identifying data; moderation guidelines prohibit unapproved clinical claims and competitor naming.
- Legal review of final copy before launch (recommended).

### 9.2 Security (NFR-4)
- Argon2id password hashing, optional TOTP 2FA (mandatory for Super Admin), 30-min idle timeout.
- JWT in HttpOnly + Secure + SameSite=Strict cookies; CSRF token on mutating admin calls.
- RBAC enforced server-side on every endpoint; audit logs for publish, delete, export, role changes.
- reCAPTCHA v3 + IP rate limits on public POST routes; honeypot field.
- Upload validation (MIME sniffing, size ≤ 5 MB, image re-encoding strips EXIF/scripts).
- Rich-text sanitisation (DOMPurify / bleach); parameterised queries only.
- Daily automated DB backups (30-day retention) + weekly restore test; R2 versioning.
- Security headers (CSP, HSTS, X-Frame-Options), dependency scanning, secrets in env manager.

### 9.3 Data privacy
- Lead forms include consent checkbox + privacy policy link (DPDP Act 2023 aligned).
- Lead export is logged; PII retention policy (e.g., purge closed-lost leads after 24 months, configurable).

---

## 10. Non-Functional Targets

| Area | Target |
|---|---|
| Performance | LCP < 1.8 s on 4G mobile; CLS < 0.1; PDP JS < 150 KB gz |
| Images | WebP, 3 sizes, `srcset`, lazy-load below fold, blur placeholder |
| Availability | 99.5% monthly; staging environment mirrors prod |
| Scalability | Comfortable at 10k+ medicines, 50k monthly visits |
| Browser support | Last 2 versions of Chrome/Edge/Safari/Firefox; Android 8+ |
| Accessibility | WCAG 2.1 AA on public portal; keyboard-navigable admin |
| SEO | Lighthouse SEO ≥ 95; 100% PDPs indexed |

---

## 11. Implementation Plan (7 Weeks)

### Phase 0 — Kick-off (before Week 1, 2–3 days)
- Confirm scope, stakeholders, content owners, brand assets, domain/hosting access.
- Collect: logo, certificates, existing product list (Excel), product photos, copy guidelines.
- Finalise brand tokens and success metrics.

### Phase 1 — UI/UX & Foundations (Weeks 1–2)

| Week | Deliverables |
|---|---|
| **1** | Sitemap & flows sign-off · Design tokens & component library (Figma) · Wireframes: Home, Catalog, PDP · Repo, CI/CD, environments, DB skeleton |
| **2** | Hi-fi designs: Public (Home, Catalog, PDP, Agency, Rate List) and Admin (Dashboard, Medicine form, Leads, Reviews) · Clickable prototype · Stakeholder review & sign-off · Content/data audit |

**Exit criteria:** signed-off prototype; data template agreed; regulatory copy for disclaimers approved.

### Phase 2 — Backend & Admin Portal (Weeks 3–4)

| Week | Deliverables |
|---|---|
| **3** | Alembic migrations (schema §6) · Auth + RBAC + 2FA · Master-data CRUD · Medicine CRUD with composition repeater · Presigned uploads + image pipeline (WebP, 3 sizes) · Audit logging |
| **4** | Admin UI: dashboard, tabbed medicine publisher, inventory table (hide/duplicate/new-launch) · Bulk importer with validation preview + bulk image assignment · Draft/Preview/Publish workflow · Settings, banners, PDF manager |

**Exit criteria:** a Catalog Manager can publish a medicine with 5 images end-to-end; import of 100-row sample succeeds with error report.

### Phase 3 — Public Portal & CRM (Weeks 5–6)

| Week | Deliverables |
|---|---|
| **5** | Public Home with live counters · Catalog filters/sort/search (autocomplete) · PDP gallery + spec tables + related items · SEO (metadata, JSON-LD, sitemap) · Compliance disclaimers & ADR section |
| **6** | Review submission + moderation queue + verification badges · Agency form, quote drawer, rate-list gate · Lead CRM (pipeline, notes, status history, WhatsApp link, CSV export) · Email notifications · Floating WhatsApp button · reCAPTCHA & rate limiting |

**Exit criteria:** all FRs (A1–A4, B1–B6) demonstrable on staging; leads from all three sources land in CRM.

### Phase 4 — Data Ingestion, QA & Launch (Week 7)

| Day | Activity |
|---|---|
| 1–2 | Load Wellsun catalog via importer; assign images; content QA by Wellsun team |
| 3 | Cross-device QA (Android low-end, iOS Safari, desktop); accessibility pass; Lighthouse/performance tuning |
| 4 | Security review, backup/restore test, load test, UAT sign-off |
| 5 | Staff training (Catalog, Sales, Super Admin) with short video guides; production deploy; DNS cut-over; submit sitemap to Search Console |

### Post-launch hypercare (Weeks 8–9)
Daily monitoring, bug-fix SLA 24–48 h, collect staff feedback, analytics review, prioritise Phase 2 backlog.

### Release gating checklist
- [ ] All P0 user stories accepted
- [ ] 0 critical / high open defects
- [ ] LCP and Lighthouse targets met
- [ ] Disclaimers & ADR content approved by regulatory team
- [ ] Backups verified, rollback plan documented
- [ ] Admin credentials issued, 2FA enabled for Super Admin
- [ ] Analytics, Search Console, uptime alerts configured

---

## 12. Testing Strategy

| Type | Scope | Tooling |
|---|---|---|
| Unit | Services, validators, composition summary builder | pytest, Vitest |
| API/integration | Auth, RBAC matrix, publish workflow, importer | pytest + httpx, test DB |
| E2E | Search → PDP → quote; admin publish; review moderation; lead status | Playwright |
| Performance | Catalog & PDP under load; image pipeline | k6, Lighthouse CI |
| Security | RBAC bypass, XSS in rich text/reviews, upload abuse | Manual + OWASP ZAP |
| UAT | Real catalog data with Wellsun staff | Checklist scripts |

---

## 13. Analytics & Reporting

- **Events:** search_used, filter_applied, pdp_view, quote_open/submit, agency_submit, ratelist_download, review_submit, whatsapp_click.
- **Dashboards:** lead funnel by source/state, top searched salts (also feeds catalog gaps), top viewed medicines, zero-result searches.
- **Tools:** GA4 + Search Console; consent banner for analytics cookies.

---

## 14. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Incomplete/inconsistent product data | Launch delay, poor search | Early data audit; importer validation; mandatory fields |
| Regulatory content issues | Legal exposure | Sign-off checkbox; legal review; prohibited-claim guidelines |
| Fake or promotional reviews | Trust damage | Moderation-first, verification badges, reCAPTCHA, license ref |
| Low-quality product photos | Weak PDPs | Photo guidelines (white background, 3 angles); crop tool; image minimums |
| Staff adoption | Catalog goes stale | Training, short SOPs, simple UI, duplicate/bulk tools |
| Slow mobile performance | Bounce, SEO | Image pipeline, ISR, CDN, performance budget in CI |
| Scope creep | Timeline slip | Frozen P0 list; Phase 2 backlog |

---

## 15. Post-Launch Roadmap (Backlog)

1. WhatsApp Cloud API automation (auto-reply, lead alerts)
2. OTP verification on rate-list and agency forms
3. Hindi / regional-language support
4. Doctor/chemist registration portal with license verification (gated clinical content)
5. Territory availability checker ("Is my district open?")
6. Product comparison and salt-substitute finder
7. Rep/MR mobile app or lead-routing by territory
8. Advanced search engine (Meilisearch) if catalog scales
9. Marketing automation (email campaigns from CRM segments)

---

## 16. Requirement Traceability

| PRD ID | Covered in | Delivered in |
|---|---|---|
| FR-A1.1 – A1.4 | §4.2 Home, §7.1 search/home/stats | Phase 3 · Wk 5 |
| FR-A2.1 – A2.2 | §4.2 Catalog, §6 indexes, §7.1 | Phase 3 · Wk 5 |
| FR-A3.1 – A3.4 | §4.2 PDP, §6 medicines/images/reviews | Phase 3 · Wk 5–6 |
| FR-A4.1 – A4.3 | §4.1 Flows 3–4, §6 leads/documents | Phase 3 · Wk 6 |
| FR-B1.1 – B1.2 | §7.3, §9.2 | Phase 2 · Wk 3 |
| FR-B2.1 – B2.2 | §5.2 | Phase 2 · Wk 4 |
| FR-B3.1 – B3.3 | §5.3–5.5, §6 | Phase 2 · Wk 3–4 |
| FR-B4.1 – B4.2 | §5.6 | Phase 3 · Wk 6 |
| FR-B5.1 – B5.2 | §5.7 | Phase 3 · Wk 6 |
| FR-B6.1 | §5.1, banners/certifications/documents tables | Phase 2 · Wk 4 |
| NFR-1 – NFR-4 | §8, §9, §10 | Throughout; verified Phase 4 |

---

## 17. Sign-off Needs From Wellsun (Open Items)

1. Brand assets (logo, colors, fonts) and certificate files
2. Current product master list (Excel) and packaging photos
3. Approved disclaimer, ADR contact, and prohibited-claims guidelines
4. Decision: show MRP publicly? (default: hidden)
5. WhatsApp business number and lead-notification recipients
6. Hosting/domain preferences and admin user list with roles
7. Review policy: who may be marked "Verified Doctor / Partner" and proof required

*End of document.*
