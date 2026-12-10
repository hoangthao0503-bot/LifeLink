-- ============================================================================
-- LifeLink Blood Donor Management System - PostgreSQL Database Schema (3NF)
-- ============================================================================
-- Uses PostgreSQL 13+ built-in gen_random_uuid() function.

-- ============================================================================
-- 1. ENUM TYPES
-- ============================================================================

CREATE TYPE user_role AS ENUM (
    'DONOR',
    'MEDICAL_STAFF',
    'INVENTORY_STAFF',
    'HOSPITAL',
    'ADMIN'
);

CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE', 'OTHER');

CREATE TYPE blood_group AS ENUM (
    'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN'
);

CREATE TYPE blood_component AS ENUM (
    'WHOLE_BLOOD',      -- Máu toàn phần
    'RED_BLOOD_CELLS',  -- Khối hồng cầu
    'PLASMA',           -- Huyết tương
    'PLATELETS'         -- Tiểu cầu
);

CREATE TYPE campaign_status AS ENUM (
    'UPCOMING',
    'ACTIVE',
    'COMPLETED',
    'CANCELLED'
);

CREATE TYPE appointment_status AS ENUM (
    'SCHEDULED',
    'CHECKED_IN',
    'SCREENING_PASSED',
    'SCREENING_DEFERRED',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
);

CREATE TYPE screening_result AS ENUM ('PASSED', 'TEMPORARY_DEFER', 'PERMANENT_DEFER');

CREATE TYPE lab_test_status AS ENUM ('PENDING', 'NEGATIVE', 'POSITIVE', 'INCONCLUSIVE');

CREATE TYPE blood_unit_status AS ENUM (
    'QUARANTINE',   -- Chờ kết quả xét nghiệm
    'AVAILABLE',    -- Đạt chuẩn, sẵn sàng cấp phát
    'RESERVED',     -- Đã giữ cho yêu cầu bệnh viện
    'ISSUED',       -- Đã xuất kho cấp phát
    'EXPIRED',      -- Hết hạn sử dụng
    'DISCARDED'     -- Hủy (dương tính hoặc hư hỏng)
);

CREATE TYPE request_urgency AS ENUM ('ROUTINE', 'URGENT', 'EMERGENCY');

CREATE TYPE request_status AS ENUM (
    'PENDING',
    'APPROVED',
    'PARTIALLY_FULFILLED',
    'FULFILLED',
    'REJECTED',
    'CANCELLED'
);

CREATE TYPE inventory_tx_type AS ENUM (
    'COLLECTION',   -- Nhập từ hiến máu
    'RELEASE',      -- Mở khóa sau xét nghiệm âm tính
    'RESERVE',      -- Giữ chỗ cho bệnh viện
    'ISSUE',        -- Xuất kho cho bệnh viện
    'DISCARD',      -- Hủy túi máu
    'EXPIRE'        -- Đánh dấu hết hạn
);

-- ============================================================================
-- 2. CORE TABLES
-- ============================================================================

-- Users & RBAC Authentication
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(20),
    role            user_role NOT NULL DEFAULT 'DONOR',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Donor Profiles (1-to-1 with users where role = DONOR)
CREATE TABLE donor_profiles (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    national_id             VARCHAR(20) NOT NULL UNIQUE, -- CCCD / CMND
    date_of_birth           DATE NOT NULL,
    gender                  gender_type NOT NULL,
    blood_type              blood_group NOT NULL DEFAULT 'UNKNOWN',
    weight_kg               NUMERIC(5,2) CHECK (weight_kg >= 30 AND weight_kg <= 250),
    address                 TEXT,
    emergency_contact_name  VARCHAR(150),
    emergency_contact_phone VARCHAR(20),
    medical_history_notes   TEXT,
    last_donation_date      DATE,
    total_donations         INTEGER NOT NULL DEFAULT 0 CHECK (total_donations >= 0),
    is_permanently_deferred BOOLEAN NOT NULL DEFAULT FALSE,
    deferred_until          DATE,
    deferral_reason         TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Staff Profiles (for MEDICAL_STAFF, INVENTORY_STAFF, ADMIN)
CREATE TABLE staff_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    employee_code   VARCHAR(30) NOT NULL UNIQUE,
    department      VARCHAR(100) NOT NULL,
    license_number  VARCHAR(50),
    position        VARCHAR(100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hospital / Receiving Unit Profiles (1-to-1 with users where role = HOSPITAL)
CREATE TABLE hospitals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    hospital_code   VARCHAR(30) NOT NULL UNIQUE,
    hospital_name   VARCHAR(200) NOT NULL,
    address         TEXT NOT NULL,
    contact_person  VARCHAR(150) NOT NULL,
    contact_phone   VARCHAR(20) NOT NULL,
    license_code    VARCHAR(50),
    is_verified     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Blood Donation Campaigns
CREATE TABLE campaigns (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    location_name       VARCHAR(200) NOT NULL,
    address             TEXT NOT NULL,
    start_date          TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,
    target_units        INTEGER NOT NULL CHECK (target_units > 0),
    max_donors_per_day  INTEGER NOT NULL DEFAULT 100 CHECK (max_donors_per_day > 0),
    status              campaign_status NOT NULL DEFAULT 'UPCOMING',
    created_by          UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_campaign_dates CHECK (end_date > start_date)
);

-- Donor Appointments
CREATE TABLE appointments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id        UUID NOT NULL REFERENCES donor_profiles(id) ON DELETE CASCADE,
    campaign_id     UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    scheduled_at    TIMESTAMPTZ NOT NULL,
    time_slot       VARCHAR(30) NOT NULL, -- e.g. '08:00-09:00'
    status          appointment_status NOT NULL DEFAULT 'SCHEDULED',
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_donor_campaign_active
    ON appointments(donor_id, campaign_id)
    WHERE status <> 'CANCELLED';

-- Health Screenings (Pre-donation checkup by Medical Staff)
CREATE TABLE health_screenings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id      UUID NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    donor_id            UUID NOT NULL REFERENCES donor_profiles(id) ON DELETE CASCADE,
    staff_id            UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    weight_kg           NUMERIC(5,2) NOT NULL CHECK (weight_kg > 0),
    height_cm           NUMERIC(5,2) CHECK (height_cm > 0),
    temperature_c       NUMERIC(4,1) NOT NULL CHECK (temperature_c BETWEEN 34.0 AND 42.0),
    systolic_bp         INTEGER NOT NULL CHECK (systolic_bp BETWEEN 60 AND 250),
    diastolic_bp        INTEGER NOT NULL CHECK (diastolic_bp BETWEEN 40 AND 150),
    heart_rate          INTEGER NOT NULL CHECK (heart_rate BETWEEN 40 AND 180),
    hemoglobin_g_dl     NUMERIC(4,1) NOT NULL CHECK (hemoglobin_g_dl BETWEEN 5.0 AND 22.0),
    questionnaire_ok    BOOLEAN NOT NULL DEFAULT TRUE,
    result              screening_result NOT NULL,
    deferral_days       INTEGER DEFAULT 0 CHECK (deferral_days >= 0),
    notes               TEXT,
    screened_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Donations (Actual blood collection record)
CREATE TABLE donations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id      UUID NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE RESTRICT,
    screening_id        UUID NOT NULL UNIQUE REFERENCES health_screenings(id) ON DELETE RESTRICT,
    donor_id            UUID NOT NULL REFERENCES donor_profiles(id) ON DELETE RESTRICT,
    campaign_id         UUID NOT NULL REFERENCES campaigns(id) ON DELETE RESTRICT,
    collected_by        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    volume_ml           INTEGER NOT NULL CHECK (volume_ml IN (250, 350, 450)),
    bag_barcode         VARCHAR(50) NOT NULL UNIQUE,
    reaction_notes      TEXT,
    donated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Blood Units (Inventory Bags)
CREATE TABLE blood_units (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_code           VARCHAR(50) NOT NULL UNIQUE,
    donation_id         UUID NOT NULL REFERENCES donations(id) ON DELETE RESTRICT,
    blood_type          blood_group NOT NULL,
    component_type      blood_component NOT NULL DEFAULT 'WHOLE_BLOOD',
    volume_ml           INTEGER NOT NULL CHECK (volume_ml > 0),
    collection_date     DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date         DATE NOT NULL,
    storage_location    VARCHAR(100) NOT NULL DEFAULT 'Kho chính - Tủ lạnh A1',
    status              blood_unit_status NOT NULL DEFAULT 'QUARANTINE',
    reserved_request_id UUID, -- FK added after blood_requests table
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_unit_expiry CHECK (expiry_date > collection_date)
);

-- Lab Tests (Mandatory infectious disease & blood typing tests per donation)
CREATE TABLE lab_tests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_id         UUID NOT NULL UNIQUE REFERENCES donations(id) ON DELETE CASCADE,
    tested_by           UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    confirmed_blood_type blood_group NOT NULL,
    hiv_status          lab_test_status NOT NULL DEFAULT 'PENDING',
    hbv_status          lab_test_status NOT NULL DEFAULT 'PENDING',
    hcv_status          lab_test_status NOT NULL DEFAULT 'PENDING',
    syphilis_status     lab_test_status NOT NULL DEFAULT 'PENDING',
    malaria_status      lab_test_status NOT NULL DEFAULT 'PENDING',
    is_safe_for_use     BOOLEAN NOT NULL DEFAULT FALSE,
    notes               TEXT,
    tested_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hospital Blood Requests
CREATE TABLE blood_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_code        VARCHAR(40) NOT NULL UNIQUE,
    hospital_id         UUID NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    blood_type          blood_group NOT NULL CHECK (blood_type <> 'UNKNOWN'),
    component_type      blood_component NOT NULL DEFAULT 'RED_BLOOD_CELLS',
    units_requested     INTEGER NOT NULL CHECK (units_requested > 0 AND units_requested <= 100),
    units_fulfilled     INTEGER NOT NULL DEFAULT 0 CHECK (units_fulfilled >= 0),
    urgency             request_urgency NOT NULL DEFAULT 'ROUTINE',
    patient_name        VARCHAR(150),
    patient_diagnosis   TEXT,
    needed_by           TIMESTAMPTZ NOT NULL,
    status              request_status NOT NULL DEFAULT 'PENDING',
    reviewed_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    rejection_reason    TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE blood_units
    ADD CONSTRAINT fk_blood_units_request
    FOREIGN KEY (reserved_request_id) REFERENCES blood_requests(id) ON DELETE SET NULL;

-- Inventory Transactions (Immutable log of every blood bag movement)
CREATE TABLE inventory_transactions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blood_unit_id       UUID NOT NULL REFERENCES blood_units(id) ON DELETE CASCADE,
    request_id          UUID REFERENCES blood_requests(id) ON DELETE SET NULL,
    transaction_type    inventory_tx_type NOT NULL,
    performed_by        UUID REFERENCES users(id) ON DELETE SET NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- System Audit Logs
CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id   VARCHAR(100),
    details     JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_donor_blood_type ON donor_profiles(blood_type);
CREATE INDEX idx_campaigns_status_dates ON campaigns(status, start_date, end_date);
CREATE INDEX idx_appointments_campaign_status ON appointments(campaign_id, status);
CREATE INDEX idx_appointments_donor ON appointments(donor_id);
CREATE INDEX idx_blood_units_available_fefo ON blood_units(blood_type, component_type, status, expiry_date);
CREATE INDEX idx_blood_units_donation ON blood_units(donation_id);
CREATE INDEX idx_blood_requests_status_urgency ON blood_requests(status, urgency, needed_by);
CREATE INDEX idx_inventory_tx_unit ON inventory_transactions(blood_unit_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
