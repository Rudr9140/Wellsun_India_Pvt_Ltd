-- Wellsun India Pvt. Ltd. — Production PostgreSQL Schema (from Implementation Plan §6.2)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS citext;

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
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT
);

CREATE TABLE packaging_types (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

CREATE TABLE salts (
  id    SERIAL PRIMARY KEY,
  name  TEXT UNIQUE NOT NULL,
  slug  TEXT UNIQUE NOT NULL
);
CREATE INDEX idx_salts_trgm ON salts USING gin (name gin_trgm_ops);

-- MEDICINES
CREATE TABLE medicines (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name          TEXT NOT NULL,
  slug                TEXT UNIQUE NOT NULL,
  tagline             TEXT,
  category_id         INT NOT NULL REFERENCES categories(id),
  dosage_form_id      INT NOT NULL REFERENCES dosage_forms(id),
  packaging_type_id   INT REFERENCES packaging_types(id),
  pack_size           TEXT NOT NULL,
  composition_summary TEXT NOT NULL,
  key_properties      TEXT,
  indications         TEXT,
  mechanism_of_action TEXT,
  dosage_administration TEXT,
  side_effects        TEXT,
  contraindications   TEXT,
  storage_conditions  TEXT,
  shelf_life_months   INT,
  rx_schedule         rx_schedule NOT NULL,
  hsn_code            TEXT,
  mrp                 NUMERIC(10,2),
  show_mrp_public     BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured         BOOLEAN NOT NULL DEFAULT FALSE,
  is_new_launch       BOOLEAN NOT NULL DEFAULT FALSE,
  regulatory_signoff  BOOLEAN NOT NULL DEFAULT FALSE,
  status              publish_status NOT NULL DEFAULT 'draft',
  published_at        TIMESTAMPTZ,
  avg_rating          NUMERIC(2,1) NOT NULL DEFAULT 0,
  review_count        INT NOT NULL DEFAULT 0,
  seo_title           TEXT,
  seo_description     TEXT,
  search_vector       TSVECTOR,
  created_by          UUID REFERENCES users(id),
  updated_by          UUID REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at          TIMESTAMPTZ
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
  url_webp_lg  TEXT NOT NULL,
  url_webp_md  TEXT NOT NULL,
  url_webp_sm  TEXT NOT NULL,
  blur_hash    TEXT,
  alt_text     TEXT,
  role         image_role NOT NULL DEFAULT 'other',
  is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   INT NOT NULL DEFAULT 0,
  CONSTRAINT max_images CHECK (sort_order BETWEEN 0 AND 4)
);
CREATE UNIQUE INDEX uq_primary_image ON medicine_images (medicine_id) WHERE is_primary;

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
