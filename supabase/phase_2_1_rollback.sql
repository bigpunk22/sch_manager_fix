-- ============================================================================
-- Melora School Management SaaS - Phase 2.1 Database Integrity Rollback
-- Rollback Reference: MIG-2026-06-20-INTEGRITY-ROLLBACK-PHASE-2-1
-- Purpose: Safely rolls back schema-level constraints applied during the Phase 2.1 remediation.
-- ============================================================================

BEGIN;

RAISE NOTICE 'Removing integrity constraints...';

-- 1. Remove Users Email unique constraint
ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS unique_user_email;

-- 2. Remove Subscriptions active unique index
DROP INDEX IF EXISTS public.unique_active_subscription;

-- 3. Remove Scores unique constraint and default context column value
ALTER TABLE public.scores
    DROP CONSTRAINT IF EXISTS unique_student_assessment_score;

ALTER TABLE public.scores 
    ALTER COLUMN school_id DROP DEFAULT;

-- 4. Remove Attendance unique constraint and default context column value
ALTER TABLE public.attendance
    DROP CONSTRAINT IF EXISTS unique_daily_attendance;

ALTER TABLE public.attendance 
    ALTER COLUMN school_id DROP DEFAULT;


RAISE NOTICE 'Deleting archive registers optionally... (Keeping them ensures no audit trail is lost)';
-- Optional: We keep the archive tables structure to avoid cascading down any historical ledger entries.
-- DROP TABLE IF EXISTS public.attendance_archive;
-- DROP TABLE IF EXISTS public.scores_archive;
-- DROP TABLE IF EXISTS public.subscriptions_archive;

RAISE NOTICE 'Rollback complete.';

COMMIT;
