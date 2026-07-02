-- ============================================================================
-- Melora School Management SaaS - Database Integrity Hardening Migration
-- Migration Reference Code: MIG-2026-06-19-INTEGRITY-FIXES
-- Purpose: Hardens the database against duplicate records, 
-- enforces tenant defaults, and guarantees referential consistency.
-- ============================================================================

BEGIN;

-- 1. PRE-MIGRATION DATA CLEANUP (DE-DUPLICATION)
-- Ensures existing data does not conflict with new constraints during promotion.

-- De-duplicate attendance records (keeps the earliest record per student per date)
DELETE FROM public.attendance
WHERE id NOT IN (
    SELECT MIN(id)
    FROM public.attendance
    GROUP BY school_id, student_id, date
);

-- De-duplicate student assessment score records (keeps the earliest score per student per assessment)
DELETE FROM public.scores
WHERE id NOT IN (
    SELECT MIN(id)
    FROM public.scores
    GROUP BY assessment_id, student_id
);

-- De-duplicate active school subscription records (keeps the earliest active subscription per school)
DELETE FROM public.subscriptions
WHERE id NOT IN (
    SELECT MIN(id)
    FROM public.subscriptions
    WHERE status = 'active'
    GROUP BY school_id
) AND status = 'active';


-- 2. APPLY ATTENDANCE INTEGRITY CONSTRAINT
-- Prevent multiple attendance registers for the same student on the same day.
ALTER TABLE public.attendance
    ADD CONSTRAINT uq_school_student_date UNIQUE (school_id, student_id, date);

-- Enable default school_id from token context on attendance insertions
ALTER TABLE public.attendance 
    ALTER COLUMN school_id SET DEFAULT public.get_auth_school_id();


-- 3. APPLY SCORE INTEGRITY CONSTRAINT
-- Prevent multiple scores for the same student under a single assessment criteria.
ALTER TABLE public.scores
    ADD CONSTRAINT uq_assessment_student UNIQUE (assessment_id, student_id);

-- Enable default school_id from token context on score insertions
ALTER TABLE public.scores 
    ALTER COLUMN school_id SET DEFAULT public.get_auth_school_id();


-- 4. APPLY SUBSCRIPTION INTEGRITY INDEX
-- Ensure that each school tenant can only possess ONE active SaaS subscription status at any time.
CREATE UNIQUE INDEX unique_active_subscription
    ON public.subscriptions (school_id)
    WHERE status = 'active';


COMMIT;
