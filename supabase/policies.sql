-- ============================================================================
-- Melora School Management SaaS - Tenant Isolation & Row-Level Security (RLS)
-- ============================================================================

-- 1. Helper Function to extract the Authenticated User's school_id context
-- This function retrieves the school_id boundary directly from the auth.jwt() claims
-- metadata, which is dynamically populated upon secure sign-in by Supabase Auth.
CREATE OR REPLACE FUNCTION public.get_auth_school_id()
RETURNS UUID AS $$
BEGIN
  RETURN NULLIF(current_setting('request.jwt.claims', true)::jsonb->'user_metadata'->>'school_id', '')::UUID;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Helper Function to check if the user is a Global Super Admin
-- Global Super Admins bypass tenant restriction boundaries for cross-school operations.
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
DECLARE
  has_super_admin BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = check_user_id
    AND r.code = 'super_admin'
  ) INTO has_super_admin;
  
  RETURN COALESCE(has_super_admin, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================================
-- 3. Enable Row-Level Security (RLS) Across Tenant Tables
-- ============================================================================

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transport_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 4. Multi-Tenant Row-Level Security Policies Spec
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SCHOOLS RLS POLICIES
-- Users can only read their own school profile; Super Admins can write.
-- ----------------------------------------------------------------------------
CREATE POLICY schools_tenant_isolation_policy ON public.schools
  FOR ALL
  TO authenticated
  USING (id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- USERS RLS POLICIES
-- Users can read and write within their own school context.
-- ----------------------------------------------------------------------------
CREATE POLICY users_tenant_isolation_policy ON public.users
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ROLES RLS POLICIES
-- Roles can be read if global (school_id is null) or specific to user's school.
-- ----------------------------------------------------------------------------
CREATE POLICY roles_tenant_isolation_policy ON public.roles
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ACADEMIC YEARS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY academic_years_tenant_isolation_policy ON public.academic_years
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ACADEMIC PERIODS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY academic_periods_tenant_isolation_policy ON public.academic_periods
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- CLASSES RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY classes_tenant_isolation_policy ON public.classes
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- SUBJECTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY subjects_tenant_isolation_policy ON public.subjects
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- TEACHERS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY teachers_tenant_isolation_policy ON public.teachers
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- PARENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY parents_tenant_isolation_policy ON public.parents
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- STUDENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY students_tenant_isolation_policy ON public.students
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ATTENDANCE RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY attendance_tenant_isolation_policy ON public.attendance
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ASSESSMENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY assessments_tenant_isolation_policy ON public.assessments
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- SCORES RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY scores_tenant_isolation_policy ON public.scores
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- INVOICES RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY invoices_tenant_isolation_policy ON public.invoices
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- INVOICE ITEMS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY invoice_items_tenant_isolation_policy ON public.invoice_items
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- PAYMENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY payments_tenant_isolation_policy ON public.payments
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- TRANSPORT ROUTES RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY transport_routes_tenant_isolation_policy ON public.transport_routes
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- TRANSPORT ASSIGNMENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY transport_assignments_tenant_isolation_policy ON public.transport_assignments
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- ANNOUNCEMENTS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY announcements_tenant_isolation_policy ON public.announcements
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY notifications_tenant_isolation_policy ON public.notifications
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- SUBSCRIPTIONS RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY subscriptions_tenant_isolation_policy ON public.subscriptions
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ----------------------------------------------------------------------------
-- AUDIT LOGS RLS POLICIES
-- Audit logs are append-only/view-only for active tenants. No deletes or updates allowed.
-- ----------------------------------------------------------------------------
CREATE POLICY audit_logs_tenant_isolation_policy ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin());

CREATE POLICY audit_logs_tenant_insert_policy ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin());


-- ============================================================================
-- 5. Extra Access Controls (Permissions, Role Junctions)
-- ============================================================================

-- USER_ROLES RLS POLICIES
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_roles_tenant_isolation_policy ON public.user_roles
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- ROLE_PERMISSIONS RLS POLICIES
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY role_permissions_tenant_isolation_policy ON public.role_permissions
  FOR ALL
  TO authenticated
  USING (
    role_id IN (
      SELECT id FROM public.roles 
      WHERE school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin()
    )
  )
  WITH CHECK (
    role_id IN (
      SELECT id FROM public.roles 
      WHERE school_id = public.get_auth_school_id() OR public.is_super_admin()
    )
  );

-- GLOBAL PERMISSIONS RLS POLICIES
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY permissions_read_policy ON public.permissions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY permissions_write_policy ON public.permissions
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- SaaS Platform Payment Methods RLS Policies
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
CREATE POLICY payment_methods_isolation_policy ON public.payment_methods
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR school_id IS NULL OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- SaaS Subscription Invoices RLS Policies
ALTER TABLE public.saas_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY saas_invoices_isolation_policy ON public.saas_invoices
  FOR ALL
  TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());


