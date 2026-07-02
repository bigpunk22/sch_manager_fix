-- @license
-- SPDX-License-Identifier: Apache-2.0
--
-- Postgres DDL Schema for Phase 9 Multi-Tenant School Management System.
-- Enforces absolute multi-tenant tenant isolation using tenant-aware RLS and schema-level indices.
--
-- CORE RULE: EVERY TABLE MUST INCLUDE schoolId (except global metadata such as system globals).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

--------------------------------------------------------------------------------
-- 1. SCHOOL / TENANT TABLE
--------------------------------------------------------------------------------
CREATE TABLE schools (
    id VARCHAR(36) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    name VARCHAR(255) NOT NULL,
    logo_url VARCHAR(512),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, GRACE, SUSPENDED, OVERDUE
    student_count INTEGER NOT NULL DEFAULT 0,
    last_payment_date TIMESTAMP WITH TIME ZONE,
    grace_started_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indices for high performance queries
CREATE INDEX idx_schools_status ON schools(status);

--------------------------------------------------------------------------------
-- 2. USER CATALOG SIGN-IN TABLE
--------------------------------------------------------------------------------
CREATE TABLE users (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL, -- SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT, PARENT
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id),
    CONSTRAINT uq_users_email UNIQUE (email)
);

-- Indices for quick lookup of matching tenant/role subsets
CREATE INDEX idx_users_tenant_role ON users(school_id, role);
CREATE INDEX idx_users_email ON users(email);

--------------------------------------------------------------------------------
-- 3. ACADEMIC YEARS
--------------------------------------------------------------------------------
CREATE TABLE academic_years (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL, -- e.g. "2025-2026 Academic Cycle"
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id)
);

CREATE INDEX idx_academic_years_active ON academic_years(school_id, is_active);

--------------------------------------------------------------------------------
-- 4. ACADEMIC PERIODS (TERMS)
--------------------------------------------------------------------------------
CREATE TABLE academic_periods (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL,
    academic_year_id VARCHAR(36) NOT NULL,
    display_name VARCHAR(100) NOT NULL, -- e.g. "Term 1", "Term 2"
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CLOSED
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id),
    FOREIGN KEY (school_id, academic_year_id) REFERENCES academic_years(school_id, id) ON DELETE CASCADE
);

--------------------------------------------------------------------------------
-- 5. CLASSROOMS
--------------------------------------------------------------------------------
CREATE TABLE classes (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- e.g. "Grade 10-A"
    grade_level VARCHAR(50) NOT NULL,
    room_number VARCHAR(50),
    max_capacity INTEGER NOT NULL DEFAULT 40,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id)
);

--------------------------------------------------------------------------------
-- 6. STUDENTS DIRECTORY
--------------------------------------------------------------------------------
CREATE TABLE students (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    user_id VARCHAR(36), -- Optional linked portal system login profile
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    enrollment_status VARCHAR(50) NOT NULL DEFAULT 'ENROLLED', -- ENROLLED, GRADUATED, SUSPENDED
    class_id VARCHAR(36),
    admission_number VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id),
    FOREIGN KEY (school_id, class_id) REFERENCES classes(school_id, id) ON DELETE SET NULL,
    FOREIGN KEY (school_id, user_id) REFERENCES users(school_id, id) ON DELETE SET NULL,
    CONSTRAINT uq_students_admission UNIQUE (school_id, admission_number)
);

CREATE INDEX idx_students_class ON students(school_id, class_id);
CREATE INDEX idx_students_admission ON students(school_id, admission_number);

--------------------------------------------------------------------------------
-- 7. GRADES / SCORES ENTRY
--------------------------------------------------------------------------------
CREATE TABLE scores (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    student_id VARCHAR(36) NOT NULL,
    academic_period_id VARCHAR(36) NOT NULL,
    subject VARCHAR(100) NOT NULL, -- e.g. "Mathematics", "Science"
    assessment_type VARCHAR(50) NOT NULL, -- EXAM, TEST, HOMEWORK, PROJECT
    points_earned NUMERIC(5, 2) NOT NULL,
    max_points NUMERIC(5, 2) NOT NULL,
    recorded_by VARCHAR(36) NOT NULL, -- links to users profile
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id),
    FOREIGN KEY (school_id, student_id) REFERENCES students(school_id, id) ON DELETE CASCADE,
    FOREIGN KEY (school_id, academic_period_id) REFERENCES academic_periods(school_id, id) ON DELETE CASCADE,
    FOREIGN KEY (school_id, recorded_by) REFERENCES users(school_id, id) ON DELETE RESTRICT
);

-- Indexes optimized for speed during report card generation
CREATE INDEX idx_scores_analysis ON scores(school_id, student_id, academic_period_id);
CREATE INDEX idx_scores_subject ON scores(school_id, subject);

--------------------------------------------------------------------------------
-- 8. PAYMENT INSTRUCTIONS / SNAPSHOT REGISTER
--------------------------------------------------------------------------------
CREATE TABLE payment_instructions (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    scope VARCHAR(50) NOT NULL DEFAULT 'global', -- global, school, invoice
    scope_id VARCHAR(36), -- references distinct targets if not global
    gateway_type VARCHAR(50) NOT NULL DEFAULT 'bank', -- momo, bank, link, cash
    title VARCHAR(255) NOT NULL,
    details TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id)
);

--------------------------------------------------------------------------------
-- 9. INVOICES LEDGER
--------------------------------------------------------------------------------
CREATE TABLE invoices (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    academic_period VARCHAR(100) NOT NULL,
    total_students INTEGER NOT NULL,
    price_per_student NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT', -- DRAFT, GENERATED, SENT, GRACE, PAID, OVERDUE, SUSPENDED
    grace_until TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id)
);

CREATE INDEX idx_invoices_status ON invoices(school_id, status);

--------------------------------------------------------------------------------
-- 10. PAYMENTS (SETTLEMENTS DETAILS)
--------------------------------------------------------------------------------
CREATE TABLE payments (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    invoice_id VARCHAR(36) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    method VARCHAR(50) NOT NULL, -- WIRE_TRANSFER, MOBILE_MONEY, CREDIT_CARD, CASH
    reference_number VARCHAR(100) NOT NULL, -- txn reference code
    verified_by VARCHAR(36), -- references verified staff user ID
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id),
    FOREIGN KEY (school_id, invoice_id) REFERENCES invoices(school_id, id) ON DELETE RESTRICT,
    CONSTRAINT uq_payments_ref UNIQUE (school_id, reference_number)
);

--------------------------------------------------------------------------------
-- 11. AUDIT LOGGING SYSTEM (IMMUTABLE RECORD)
--------------------------------------------------------------------------------
CREATE TABLE audit_logs (
    id VARCHAR(36) NOT NULL,
    school_id VARCHAR(36) NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    actor_type VARCHAR(50) NOT NULL, -- super_admin, system, school_admin
    actor_id VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL, -- INVOICE_GENERATED, PAYMENT_CONFIRMED, RESULT_PUBLISHED etc.
    target_type VARCHAR(50) NOT NULL,
    target_id VARCHAR(255) NOT NULL,
    details TEXT NOT NULL,
    metadata JSONB,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    PRIMARY KEY (school_id, id)
);

-- Highly optimized query layout for system audit reviews
CREATE INDEX idx_audit_lookup ON audit_logs(school_id, action, timestamp DESC);

--------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES FOR TOTAL TENANT ISOLATION
--------------------------------------------------------------------------------

-- Enable Row Level Security across all structural student tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Dynamic Tenant Context Binding via Postgres session variable
-- Context parameter 'app.current_school_id' is populated on every request connection by the connection pool.

CREATE POLICY tenant_users_isolation ON users
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_years_isolation ON academic_years
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_periods_isolation ON academic_periods
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_classes_isolation ON classes
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_students_isolation ON students
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_scores_isolation ON scores
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_invoices_isolation ON invoices
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_payments_isolation ON payments
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_instructions_isolation ON payment_instructions
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));

CREATE POLICY tenant_logs_isolation ON audit_logs
    TO authenticated
    USING (school_id = current_setting('app.current_school_id', true));
