-- ============================================================================
-- Melora School Management SaaS - Database Integrity Verification Tests
-- Reference: TEST-2026-06-20-INTEGRITY-VERIFICATION-PHASE-2-1
-- Purpose: Simulates operations to prove that:
--   1. Valid entries are successfully persisted.
--   2. Key constraints block duplicate student-days registers under attendance.
--   3. Key constraints block duplicate grades under individual assessment metrics.
--   4. Filtered indexes enforce a single active subscription per tenant school.
--   5. Unique constraint blocks duplicate emails within public user profiles.
-- ============================================================================

-- Wrap everything in a transaction block
BEGIN;

-- Setup Mock Tenant (School) & prerequisite records for isolated testing
-- We will use secure unique temporary identifiers for clean execution bounds.
DECLARE
  v_school_id UUID := gen_random_uuid();
  v_academic_year_id UUID := gen_random_uuid();
  v_academic_period_id UUID := gen_random_uuid();
  v_class_id UUID := gen_random_uuid();
  v_subject_id UUID := gen_random_uuid();
  v_student_id UUID := gen_random_uuid();
  v_assessment_id UUID := gen_random_uuid();
  v_attendance_id_1 UUID := gen_random_uuid();
  v_score_id_1 UUID := gen_random_uuid();
  v_sub_id_1 UUID := gen_random_uuid();
  v_user_id_1 UUID := gen_random_uuid();
  v_user_id_2 UUID := gen_random_uuid();
  
  v_error_occurred BOOLEAN := FALSE;
BEGIN

  RAISE NOTICE '--- PHASE 2.1 DATA INTEGRITY INTEGRATED VERIFICATION TESTS ---';

  -- 1. PERSIST BASE DIRECTORIES
  RAISE NOTICE 'Setting up temporary mock architecture...';
  
  INSERT INTO public.schools (id, name, subdomain, status)
  VALUES (v_school_id, 'Audit Test Academy', 'audit-test-academy', 'active');
  
  INSERT INTO public.academic_years (id, school_id, name, start_date, end_date, status)
  VALUES (v_academic_year_id, v_school_id, 'Test Year 2026', '2026-01-01', '2026-12-31', 'current');
  
  INSERT INTO public.academic_periods (id, school_id, academic_year_id, name, start_date, end_date, status)
  VALUES (v_academic_period_id, v_school_id, v_academic_year_id, 'Test Term 1', '2026-01-01', '2026-04-30', 'current');
  
  INSERT INTO public.classes (id, school_id, name, grade_level, stream, current_academic_year_id)
  VALUES (v_class_id, v_school_id, 'Audit Class 101', 10, 'A', v_academic_year_id);
  
  INSERT INTO public.subjects (id, school_id, name, code)
  VALUES (v_subject_id, v_school_id, 'Audit Mathematics', 'AUDIT-MATH');
  
  INSERT INTO public.students (id, school_id, first_name, last_name, date_of_birth, enrollment_number, class_id, status)
  VALUES (v_student_id, v_school_id, 'John', 'Doe', '2016-05-15', 'ENR-AUDIT-001', v_class_id, 'active');
  
  INSERT INTO public.assessments (id, school_id, class_id, academic_period_id, subject_id, name, max_score, weight, date)
  VALUES (v_assessment_id, v_school_id, v_class_id, v_academic_period_id, v_subject_id, 'Audit Classwork 1', 100.00, 1.00, '2026-06-19');


  -- 2. VERIFICATION TEST A: VALID ENTRIES SUCCEED
  RAISE NOTICE 'Running Test A: Valid inserts must persist successfully...';
  
  INSERT INTO public.attendance (id, school_id, student_id, class_id, date, status)
  VALUES (v_attendance_id_1, v_school_id, v_student_id, v_class_id, '2026-06-19', 'present');
  
  INSERT INTO public.scores (id, school_id, assessment_id, student_id, score_obtained)
  VALUES (v_score_id_1, v_school_id, v_assessment_id, v_student_id, 92.50);
  
  INSERT INTO public.subscriptions (id, school_id, plan_name, status, start_date, end_date, price_per_month)
  VALUES (v_sub_id_1, v_school_id, 'starter', 'active', '2026-06-19', '2026-12-19', 49.00);

  INSERT INTO public.users (id, school_id, email, first_name, last_name, status)
  VALUES (v_user_id_1, v_school_id, 'john.doe.audit@melora.edu', 'John', 'Doe', 'active');
  
  RAISE NOTICE 'Test A Result: SUCCESS (Valid entries persisted without error)';


  -- 3. VERIFICATION TEST B: DUPLICATE ATTENDANCE BLOCKED
  RAISE NOTICE 'Running Test B: Duplicate attendance entry on the same student-date must be blocked...';
  v_error_occurred := FALSE;
  BEGIN
    INSERT INTO public.attendance (school_id, student_id, class_id, date, status)
    VALUES (v_school_id, v_student_id, v_class_id, '2026-06-19', 'absent');
  EXCEPTION WHEN UNIQUE_VIOLATION THEN
    v_error_occurred := TRUE;
    RAISE NOTICE 'Test B Result: SUCCESS (Duplicate attendance blocked safely by index: unique_daily_attendance)';
  END;
  
  IF NOT v_error_occurred THEN
    RAISE EXCEPTION 'Test B Failed! Duplicate attendance entry was allowed.';
  END IF;


  -- 4. VERIFICATION TEST C: DUPLICATE GRADES BLOCKED
  RAISE NOTICE 'Running Test C: Duplicate score on the same assessment-student must be blocked...';
  v_error_occurred := FALSE;
  BEGIN
    INSERT INTO public.scores (school_id, assessment_id, student_id, score_obtained)
    VALUES (v_school_id, v_assessment_id, v_student_id, 85.00);
  EXCEPTION WHEN UNIQUE_VIOLATION THEN
    v_error_occurred := TRUE;
    RAISE NOTICE 'Test C Result: SUCCESS (Duplicate score blocked safely by index: unique_student_assessment_score)';
  END;
  
  IF NOT v_error_occurred THEN
    RAISE EXCEPTION 'Test C Failed! Duplicate assessment score was allowed.';
  END IF;


  -- 5. VERIFICATION TEST D: DUPLICATE ACTIVE SUBSCRIPTIONS BLOCKED
  RAISE NOTICE 'Running Test D: School can possess only one ACTIVE subscription...';
  v_error_occurred := FALSE;
  
  -- Insert trial (non-active) subscription first (should succeed - multi trial/non-active allowed)
  INSERT INTO public.subscriptions (school_id, plan_name, status, start_date, end_date, price_per_month)
  VALUES (v_school_id, 'trial', 'expired', '2026-01-01', '2026-01-31', 0.00);
  
  BEGIN
    -- Attempting to add a second active subscription
    INSERT INTO public.subscriptions (school_id, plan_name, status, start_date, end_date, price_per_month)
    VALUES (v_school_id, 'grow', 'active', '2026-06-19', '2026-12-19', 99.00);
  EXCEPTION WHEN UNIQUE_VIOLATION THEN
    v_error_occurred := TRUE;
    RAISE NOTICE 'Test D Result: SUCCESS (Second active subscription blocked safely by filtered index: unique_active_subscription)';
  END;
  
  IF NOT v_error_occurred THEN
    RAISE EXCEPTION 'Test D Failed! Duplicate active subscription was allowed.';
  END IF;


  -- 6. VERIFICATION TEST E: DUPLICATE EMAIL BLOCKED
  RAISE NOTICE 'Running Test E: public.users.email uniqueness must be enforced...';
  v_error_occurred := FALSE;
  BEGIN
    INSERT INTO public.users (id, school_id, email, first_name, last_name, status)
    VALUES (v_user_id_2, v_school_id, 'john.doe.audit@melora.edu', 'Duplicate', 'John', 'active');
  EXCEPTION WHEN UNIQUE_VIOLATION THEN
    v_error_occurred := TRUE;
    RAISE NOTICE 'Test E Result: SUCCESS (Duplicate email blocked safely by constraint: unique_user_email)';
  END;
  
  IF NOT v_error_occurred THEN
    RAISE EXCEPTION 'Test E Failed! Duplicate email entry was allowed in public.users.';
  END IF;


  RAISE NOTICE 'All SQL validation check metrics processed successfully.';
END;
$$;

-- Always rollback after verification test run to keep the DB clean
ROLLBACK;
