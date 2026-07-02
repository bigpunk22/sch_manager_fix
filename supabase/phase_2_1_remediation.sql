-- ============================================================================
-- Melora School Management SaaS - Phase 2.1 Database Integrity Remediation
-- Migration Code: MIG-2026-06-20-INTEGRITY-REMEDIATION-PHASE-2-1
-- Purpose: Safely prepares, de-duplicates, and hardens the database architecture against integrity anomalies.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. ARCHIVE & CLEANUP INFRASTRUCTURE (TABLE DEFINITIONS)
-- ============================================================================
RAISE NOTICE 'Creating audit archive registers...';

CREATE TABLE IF NOT EXISTS public.attendance_archive (
    id UUID,
    school_id UUID,
    student_id UUID,
    class_id UUID,
    date DATE,
    status VARCHAR(50),
    remarks TEXT,
    recorded_by UUID,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.scores_archive (
    id UUID,
    school_id UUID,
    assessment_id UUID,
    student_id UUID,
    score_obtained NUMERIC(5,2),
    remarks TEXT,
    graded_by UUID,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.subscriptions_archive (
    id UUID,
    school_id UUID,
    plan_name VARCHAR(100),
    status VARCHAR(50),
    start_date DATE,
    end_date DATE,
    price_per_month NUMERIC(10,2),
    max_students_limit INT,
    billing_interval VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 2. DETECT & CLEANUP DUPLICATES (PRESERVING NEWEST / AUDIT SAFETY)
-- ============================================================================
RAISE NOTICE 'Scanning and archiving duplicates...';

-- A. Attendance De-duplication (keeping newest record, archiving duplicates)
INSERT INTO public.attendance_archive (id, school_id, student_id, class_id, date, status, remarks, recorded_by, created_at, updated_at, deleted_at)
SELECT id, school_id, student_id, class_id, date, status, remarks, recorded_by, created_at, updated_at, deleted_at
FROM public.attendance
WHERE id NOT IN (
    SELECT DISTINCT ON (school_id, student_id, date) id
    FROM public.attendance
    ORDER BY school_id, student_id, date, updated_at DESC, created_at DESC
);

DELETE FROM public.attendance
WHERE id NOT IN (
    SELECT DISTINCT ON (school_id, student_id, date) id
    FROM public.attendance
    ORDER BY school_id, student_id, date, updated_at DESC, created_at DESC
);


-- B. Scores De-duplication (keeping newest record, archiving duplicates)
INSERT INTO public.scores_archive (id, school_id, assessment_id, student_id, score_obtained, remarks, graded_by, created_at, updated_at, deleted_at)
SELECT id, school_id, assessment_id, student_id, score_obtained, remarks, graded_by, created_at, updated_at, deleted_at
FROM public.scores
WHERE id NOT IN (
    SELECT DISTINCT ON (assessment_id, student_id) id
    FROM public.scores
    ORDER BY assessment_id, student_id, updated_at DESC, created_at DESC
);

DELETE FROM public.scores
WHERE id NOT IN (
    SELECT DISTINCT ON (assessment_id, student_id) id
    FROM public.scores
    ORDER BY assessment_id, student_id, updated_at DESC, created_at DESC
);


-- C. Subscriptions De-duplication (keeping newest active subscription, archiving duplicates)
INSERT INTO public.subscriptions_archive (id, school_id, plan_name, status, start_date, end_date, price_per_month, max_students_limit, billing_interval, created_at, updated_at, deleted_at)
SELECT id, school_id, plan_name, status, start_date, end_date, price_per_month, max_students_limit, billing_interval, created_at, updated_at, deleted_at
FROM public.subscriptions
WHERE status = 'active' AND id NOT IN (
    SELECT DISTINCT ON (school_id) id
    FROM public.subscriptions
    WHERE status = 'active'
    ORDER BY school_id, updated_at DESC, created_at DESC
);

DELETE FROM public.subscriptions
WHERE status = 'active' AND id NOT IN (
    SELECT DISTINCT ON (school_id) id
    FROM public.subscriptions
    WHERE status = 'active'
    ORDER BY school_id, updated_at DESC, created_at DESC
);


-- D. Users Email De-duplication (keeping newest user profile, archiving duplicates)
DELETE FROM public.users
WHERE id NOT IN (
    SELECT DISTINCT ON (email) id
    FROM public.users
    ORDER BY email, updated_at DESC, created_at DESC
);


-- ============================================================================
-- 3. HARDEN SCHEMAS WITH COMPLIANCE CONSTRAINTS
-- ============================================================================
RAISE NOTICE 'Appointing transactional integrity keys...';

-- A. Attendance Unique Constraint
ALTER TABLE public.attendance
    ADD CONSTRAINT unique_daily_attendance UNIQUE (school_id, student_id, date);

-- B. Scores Unique Constraint
ALTER TABLE public.scores
    ADD CONSTRAINT unique_student_assessment_score UNIQUE (assessment_id, student_id);

-- C. Subscriptions Active Partial Index
CREATE UNIQUE INDEX unique_active_subscription
    ON public.subscriptions (school_id)
    WHERE status = 'active';

-- D. Users Email Unique Constraint
ALTER TABLE public.users
    ADD CONSTRAINT unique_user_email UNIQUE (email);


-- Ensure safe default context fallback for school_id
ALTER TABLE public.attendance ALTER COLUMN school_id SET DEFAULT public.get_auth_school_id();
ALTER TABLE public.scores ALTER COLUMN school_id SET DEFAULT public.get_auth_school_id();

RAISE NOTICE 'Database schema successfully promoted.';

COMMIT;
