-- ============================================================================
-- Melora School Management SaaS - Database Integrity Rollback Script
-- Rollback Reference: MIG-2026-06-19-INTEGRITY-ROLLBACK
-- Purpose: Safely rolls back the integrity constraints applied by the hardening migration.
-- ============================================================================

BEGIN;

-- 1. DROP SUBSCRIPTION UNIQUE INDEX
DROP INDEX IF EXISTS unique_active_subscription;

-- 2. DROP SCORE INTEGRITY CONSTRAINT AND DEFAULT COLUMN VALUE
ALTER TABLE public.scores
    DROP CONSTRAINT IF EXISTS uq_assessment_student;

ALTER TABLE public.scores 
    ALTER COLUMN school_id DROP DEFAULT;

-- 3. DROP ATTENDANCE INTEGRITY CONSTRAINT AND DEFAULT COLUMN VALUE
ALTER TABLE public.attendance
    DROP CONSTRAINT IF EXISTS uq_school_student_date;

ALTER TABLE public.attendance 
    ALTER COLUMN school_id DROP DEFAULT;

COMMIT;
