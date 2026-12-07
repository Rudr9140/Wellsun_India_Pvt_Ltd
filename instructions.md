# Wellsun India Pvt. Ltd. — Setup, External Connections & Run Instructions

This guide walks you through configuring all external connections (database, cloud storage, email, reCAPTCHA, WhatsApp, analytics) and running both the **Backend (FastAPI)** and **Frontend (Next.js)** of the Wellsun India Dual-Sided Platform.

---

## 1. Quick Start (Local Development — Zero External Setup Required)

Out of the box, the platform is pre-configured to run locally using **SQLite** (`backend/wellsun.db`) and **local file storage** (`backend/uploads/`) with auto-seeded pharmaceutical catalog data, WebP product packaging images, and a sample Master Rate List PDF.

### Step 1: Start the Backend API (Terminal 1)
```powershell
cd "C:\Users\Rudresh Dubey\Desktop\Wellsun\backend"
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
- Backend API: `http://localhost:8000`
- Interactive API Docs (Swagger): `http://localhost:8000/docs`

### Step 2: Start the Frontend Web App (Terminal 2)
```powershell
cd "C:\Users\Rudresh Dubey\Desktop\Wellsun\frontend"
npm run dev
```
- Public Portal (Side A): `http://localhost:3000`
- Admin / Catalog CMS (Side B): `http://localhost:3000/admin/login`

---

## 2. Demo Admin Credentials (Side B)

The database is auto-seeded on first startup with 3 role-based accounts (matching the RBAC matrix in the implementation plan):

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Super Admin** | `superadmin@wellsun.in` | `Wellsun@2026` | Full access: Catalog, CRM, Reviews, Users, Audit Log, Site Settings |
| **Catalog Manager** | `catalog@wellsun.in` | `Wellsun@2026` | Medicines, Compositions, Images, Bulk CSV Importer, Categories, Banners, PDFs |
| **Sales Executive** | `sales@wellsun.in` | `Wellsun@2026` | Lead CRM Pipeline, Notes, WhatsApp Follow-up, CSV Export, Review Moderation |

> **Important:** Change these passwords or deactivate demo accounts in `/admin/users` before deploying to production.

---

## 3. Entering External Connections & Links

### A. Backend Environment Variables (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```powershell
copy backend\.env.example backend\.env
```
Open `backend/.env` and fill in your production/external credentials:

1. **PostgreSQL Database (Recommended for Production)**
   - Provision a managed PostgreSQL 15+ database (e.g., Supabase, Neon, RDS, or Railway).
   - Run `backend/schema.sql` against your database if you want the PostgreSQL-specific `tsvector` and `pg_trgm` indexes, or let SQLAlchemy create tables automatically on startup.
   - Set:
     ```env
     DATABASE_URL=postgresql+psycopg2://USER:PASSWORD@HOST:5432/wellsun_db
     ```

2. **JWT & Cookie Security**
   - Generate a strong 64-character random key for `SECRET_KEY`.
   - In HTTPS production, set `COOKIE_SECURE=true`.
   - Set `FRONTEND_URL` and `ALLOWED_ORIGINS` to your live domain (e.g. `https://www.wellsunindia.com`).

3. **Cloudflare R2 / AWS S3 Storage (Product Images & Rate List PDFs)**
   - Create an R2 bucket in Cloudflare Dashboard → R2 → Create Bucket, enable a public custom domain or `r2.dev` URL, and create an R2 API Token (Read & Write).
   - Set:
     ```env
     R2_ENDPOINT_URL=https://<YOUR_ACCOUNT_ID>.r2.cloudflarestorage.com
     R2_ACCESS_KEY_ID=<YOUR_R2_ACCESS_KEY>
     R2_SECRET_ACCESS_KEY=<YOUR_R2_SECRET_KEY>
     R2_BUCKET_NAME=wellsun-media
     R2_PUBLIC_BASE_URL=https://cdn.wellsunindia.com
     ```
   - *Note:* If left blank, uploads are stored locally in `backend/uploads/` and served at `http://localhost:8000/uploads/...`.

4. **SMTP Email Notifications (Lead Alerts to Sales)**
   - Use any SMTP provider (Amazon SES, SendGrid, Postmark, Zoho Mail, or Gmail App Password).
   - Set:
     ```env
     SMTP_HOST=smtp.zeptomail.in
     SMTP_PORT=587
     SMTP_USER=emailapikey
     SMTP_PASSWORD=<YOUR_SMTP_PASSWORD>
     SMTP_FROM_EMAIL=noreply@wellsunindia.com
     ```
   - Configure recipient email addresses inside the Admin Portal under **Settings → Lead Notification Emails**.

5. **Google reCAPTCHA v3 (Spam Protection on Reviews & Forms)**
   - Register your domain at [Google reCAPTCHA Admin](https://www.google.com/recaptcha/admin) (choose **reCAPTCHA v3**).
   - Set `RECAPTCHA_SECRET_KEY=<YOUR_SECRET_KEY>` in `backend/.env` and `NEXT_PUBLIC_RECAPTCHA_SITE_KEY=<YOUR_SITE_KEY>` in `frontend/.env.local`.

---

### B. Frontend Environment Variables (`frontend/.env.local`)
Copy `frontend/.env.local.example` to `frontend/.env.local`:
```powershell
copy frontend\.env.local.example frontend\.env.local
```
Fill in:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_MEDIA_BASE_URL=http://localhost:8000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_WHATSAPP_NUMBER=919876543210
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=
NEXT_PUBLIC_GA_MEASUREMENT_ID=
```
- **Production API URL:** Change `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_MEDIA_BASE_URL` to your deployed backend domain (e.g., `https://api.wellsunindia.com/api/v1` and `https://api.wellsunindia.com`).
- **Google Analytics 4:** Add your GA4 Measurement ID (`G-XXXXXXXXXX`) to `NEXT_PUBLIC_GA_MEASUREMENT_ID`.

---

### C. Business Links & Compliance Content (Configured via Admin UI)
Once logged in as **Super Admin** (`/admin/settings`), you can update these live without touching code:
1. **WhatsApp Business Number** (used by the floating WhatsApp button, Agency success screen, and Lead CRM "Reply on WhatsApp" button).
2. **Statutory Pharma Disclaimer** (displayed on every Product Detail Page, Rate List page, and Footer).
3. **Pharmacovigilance / ADR Contact** (Officer name, email, and helpline shown on `/pharmacovigilance` and Footer).
4. **Registered Office Address & Contact Info**.
5. **Master Rate List PDF** (upload your real PDF under **Admin → Content → Documents**).
6. **Certifications & Homepage Banners** (upload under **Admin → Content**).

---

## 4. Running Tests & Production Build

### Backend Tests
```powershell
cd "C:\Users\Rudresh Dubey\Desktop\Wellsun\backend"
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Production Build Check
```powershell
cd "C:\Users\Rudresh Dubey\Desktop\Wellsun\frontend"
npm run build
npm run start
```
