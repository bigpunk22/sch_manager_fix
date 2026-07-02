-- ============================================================================
-- Melora School Management SaaS - Phase 3.1 Security Hardening Migrations
-- Target: Multi-Tenant Isolation & Dynamic RBAC Write Protection
-- IDEMPOTENT MIGRATION SCRIPT
-- ============================================================================

-- A. Create dynamic permission checker helper
-- Security Definer ensures access checks bypass recursive RLS queries on RBAC tables. 
-- Explicit search_path prevents search_path hijack vulnerabilities.
CREATE OR REPLACE FUNCTION public.auth_has_permission(required_permission VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
  -- Super admins bypass permission checks
  IF public.is_super_admin() THEN
    RETURN TRUE;
  END IF;

  RETURN EXISTS (
    SELECT 1 
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON ur.role_id = rp.role_id
    JOIN public.permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = auth.uid() 
      AND p.code = required_permission
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- B. Enable standard & forced RLS on target tables
ALTER TABLE public.student_parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_parents FORCE ROW LEVEL SECURITY;

ALTER TABLE public.grading_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grading_systems FORCE ROW LEVEL SECURITY;

ALTER TABLE public.grade_scales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grade_scales FORCE ROW LEVEL SECURITY;

ALTER TABLE public.fee_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_categories FORCE ROW LEVEL SECURITY;


-- ----------------------------------------------------------------------------
-- SECTION 1: student_parents Table Isolation Policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS select_student_parents_isolated ON public.student_parents;
CREATE POLICY select_student_parents_isolated ON public.student_parents
    FOR SELECT TO authenticated 
    USING (
        public.is_super_admin() OR 
        EXISTS (
            SELECT 1 FROM public.students s 
            WHERE s.id = student_parents.student_id 
              AND s.school_id = public.get_auth_school_id()
        )
    );

DROP POLICY IF EXISTS insert_student_parents_isolated ON public.student_parents;
CREATE POLICY insert_student_parents_isolated ON public.student_parents
    FOR INSERT TO authenticated 
    WITH CHECK (
        public.is_super_admin() OR (
            (public.auth_has_permission('parents.create') OR public.auth_has_permission('students.create')) AND 
            EXISTS (
                SELECT 1 FROM public.students s 
                WHERE s.id = student_parents.student_id 
                  AND s.school_id = public.get_auth_school_id()
            ) AND 
            EXISTS (
                SELECT 1 FROM public.parents p 
                WHERE p.id = student_parents.parent_id 
                  AND p.school_id = public.get_auth_school_id()
            )
        )
    );

DROP POLICY IF EXISTS update_student_parents_isolated ON public.student_parents;
CREATE POLICY update_student_parents_isolated ON public.student_parents
    FOR UPDATE TO authenticated 
    USING (
        public.is_super_admin() OR (
            (public.auth_has_permission('students.edit') OR public.auth_has_permission('parents.create')) AND 
            EXISTS (
                SELECT 1 FROM public.students s 
                WHERE s.id = student_parents.student_id 
                  AND s.school_id = public.get_auth_school_id()
            )
        )
    )
    WITH CHECK (
        public.is_super_admin() OR (
            (public.auth_has_permission('students.edit') OR public.auth_has_permission('parents.create')) AND 
            EXISTS (
                SELECT 1 FROM public.students s 
                WHERE s.id = student_parents.student_id 
                  AND s.school_id = public.get_auth_school_id()
            ) AND 
            EXISTS (
                SELECT 1 FROM public.parents p 
                WHERE p.id = student_parents.parent_id 
                  AND p.school_id = public.get_auth_school_id()
            )
        )
    );

DROP POLICY IF EXISTS delete_student_parents_isolated ON public.student_parents;
CREATE POLICY delete_student_parents_isolated ON public.student_parents
    FOR DELETE TO authenticated 
    USING (
        public.is_super_admin() OR (
            (public.auth_has_permission('students.delete')) AND 
            EXISTS (
                SELECT 1 FROM public.students s 
                WHERE s.id = student_parents.student_id 
                  AND s.school_id = public.get_auth_school_id()
            )
        )
    );


-- ----------------------------------------------------------------------------
-- SECTION 2: grading_systems Table Isolation Policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS select_grading_systems_isolated ON public.grading_systems;
CREATE POLICY select_grading_systems_isolated ON public.grading_systems
    FOR SELECT TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin());

DROP POLICY IF EXISTS insert_grading_systems_isolated ON public.grading_systems;
CREATE POLICY insert_grading_systems_isolated ON public.grading_systems
    FOR INSERT TO authenticated 
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );

DROP POLICY IF EXISTS update_grading_systems_isolated ON public.grading_systems;
CREATE POLICY update_grading_systems_isolated ON public.grading_systems
    FOR UPDATE TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );

DROP POLICY IF EXISTS delete_grading_systems_isolated ON public.grading_systems;
CREATE POLICY delete_grading_systems_isolated ON public.grading_systems
    FOR DELETE TO authenticated 
    USING (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );


-- ----------------------------------------------------------------------------
-- SECTION 3: grade_scales Table Isolation Policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS select_grade_scales_isolated ON public.grade_scales;
CREATE POLICY select_grade_scales_isolated ON public.grade_scales
    FOR SELECT TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin());

DROP POLICY IF EXISTS insert_grade_scales_isolated ON public.grade_scales;
CREATE POLICY insert_grade_scales_isolated ON public.grade_scales
    FOR INSERT TO authenticated 
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );

DROP POLICY IF EXISTS update_grade_scales_isolated ON public.grade_scales;
CREATE POLICY update_grade_scales_isolated ON public.grade_scales
    FOR UPDATE TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );

DROP POLICY IF EXISTS delete_grade_scales_isolated ON public.grade_scales;
CREATE POLICY delete_grade_scales_isolated ON public.grade_scales
    FOR DELETE TO authenticated 
    USING (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('school.edit'))
    );


-- ----------------------------------------------------------------------------
-- SECTION 4: fee_categories Table Isolation Policies
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS select_fee_categories_isolated ON public.fee_categories;
CREATE POLICY select_fee_categories_isolated ON public.fee_categories
    FOR SELECT TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin());

DROP POLICY IF EXISTS insert_fee_categories_isolated ON public.fee_categories;
CREATE POLICY insert_fee_categories_isolated ON public.fee_categories
    FOR INSERT TO authenticated 
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('finance.approve'))
    );

DROP POLICY IF EXISTS update_fee_categories_isolated ON public.fee_categories;
CREATE POLICY update_fee_categories_isolated ON public.fee_categories
    FOR UPDATE TO authenticated 
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
    WITH CHECK (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('finance.approve'))
    );

DROP POLICY IF EXISTS delete_fee_categories_isolated ON public.fee_categories;
CREATE POLICY delete_fee_categories_isolated ON public.fee_categories
    FOR DELETE TO authenticated 
    USING (
        (school_id = public.get_auth_school_id() OR public.is_super_admin()) AND 
        (public.is_super_admin() OR public.auth_has_permission('finance.approve'))
    );


-- ----------------------------------------------------------------------------
-- SECTION 5: Dynamic RBAC Tables Hardening (Prevent Privilege Escalation)
-- Removes highly insecure "Allow authenticated write ..." wildcard policies.
-- ----------------------------------------------------------------------------

-- 5.1 Clean up any pre-existing policies on RBAC tables to avoid conflicts
DROP POLICY IF EXISTS "Allow public read-access to user_roles" ON public.user_roles;
DROP POLICY IF EXISTS "Allow authenticated full write on user_roles" ON public.user_roles;
DROP POLICY IF EXISTS user_roles_tenant_isolation_policy ON public.user_roles;
DROP POLICY IF EXISTS user_roles_tenant_policy ON public.user_roles;

DROP POLICY IF EXISTS "Allow public read-access to role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS "Allow authenticated full write on role_permissions" ON public.role_permissions;
DROP POLICY IF EXISTS role_permissions_tenant_isolation_policy ON public.role_permissions;
DROP POLICY IF EXISTS role_permissions_tenant_policy ON public.role_permissions;

DROP POLICY IF EXISTS "Allow public read-access to permissions" ON public.permissions;
DROP POLICY IF EXISTS "Allow authenticated admin write on permissions" ON public.permissions;
DROP POLICY IF EXISTS permissions_read_policy ON public.permissions;
DROP POLICY IF EXISTS permissions_write_policy ON public.permissions;


-- 5.2 hardened user_roles split policies
CREATE POLICY select_user_roles_hardened ON public.user_roles
    FOR SELECT TO authenticated 
    USING (
        public.is_super_admin() OR 
        EXISTS (
            SELECT 1 FROM public.roles r 
            WHERE r.id = user_roles.role_id 
              AND (r.school_id = public.get_auth_school_id() OR r.school_id IS NULL)
        )
    );

CREATE POLICY insert_user_roles_hardened ON public.user_roles
    FOR INSERT TO authenticated 
    WITH CHECK (
        public.is_super_admin() OR (
            -- Actor must have the specific and explicit users:write permission to modify assignments
            public.auth_has_permission('users:write') AND 
            -- Bounded tenant check on both role and target user
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = user_roles.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin' -- Non-super admin cannot grant 'super_admin' role
            ) AND 
            EXISTS (
                SELECT 1 FROM public.users u 
                WHERE u.id = user_roles.user_id 
                  AND u.school_id = public.get_auth_school_id()
            )
        )
    );

CREATE POLICY update_user_roles_hardened ON public.user_roles
    FOR UPDATE TO authenticated 
    USING (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = user_roles.role_id 
                  AND r.school_id = public.get_auth_school_id()
            )
        )
    )
    WITH CHECK (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = user_roles.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin'
            ) AND 
            EXISTS (
                SELECT 1 FROM public.users u 
                WHERE u.id = user_roles.user_id 
                  AND u.school_id = public.get_auth_school_id()
            )
        )
    );

CREATE POLICY delete_user_roles_hardened ON public.user_roles
    FOR DELETE TO authenticated 
    USING (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = user_roles.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin'
            ) AND
            EXISTS (
                SELECT 1 FROM public.users u 
                WHERE u.id = user_roles.user_id 
                  AND u.school_id = public.get_auth_school_id()
            )
        )
    );


-- 5.3 hardened role_permissions split policies
CREATE POLICY select_role_permissions_hardened ON public.role_permissions
    FOR SELECT TO authenticated 
    USING (
        public.is_super_admin() OR 
        EXISTS (
            SELECT 1 FROM public.roles r 
            WHERE r.id = role_permissions.role_id 
              AND (r.school_id = public.get_auth_school_id() OR r.school_id IS NULL)
        )
    );

CREATE POLICY insert_role_permissions_hardened ON public.role_permissions
    FOR INSERT TO authenticated 
    WITH CHECK (
        public.is_super_admin() OR (
            -- Only tenant administrators with users:write can edit permissions attached to a local role
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = role_permissions.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin'
            )
        )
    );

CREATE POLICY update_role_permissions_hardened ON public.role_permissions
    FOR UPDATE TO authenticated 
    USING (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = role_permissions.role_id 
                  AND r.school_id = public.get_auth_school_id()
            )
        )
    )
    WITH CHECK (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = role_permissions.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin'
            )
        )
    );

CREATE POLICY delete_role_permissions_hardened ON public.role_permissions
    FOR DELETE TO authenticated 
    USING (
        public.is_super_admin() OR (
            public.auth_has_permission('users:write') AND 
            EXISTS (
                SELECT 1 FROM public.roles r 
                WHERE r.id = role_permissions.role_id 
                  AND r.school_id = public.get_auth_school_id()
                  AND r.code <> 'super_admin'
            )
        )
    );


-- 5.4 hardened permissions split policies
CREATE POLICY select_permissions_global ON public.permissions
    FOR SELECT TO authenticated 
    USING (true);

-- System permissions are strictly read-only for tenant actors. 
-- Only global super_admins may register or prune elements from permissions ledger.
CREATE POLICY insert_permissions_super_only ON public.permissions
    FOR INSERT TO authenticated 
    WITH CHECK (public.is_super_admin());

CREATE POLICY update_permissions_super_only ON public.permissions
    FOR UPDATE TO authenticated 
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

CREATE POLICY delete_permissions_super_only ON public.permissions
    FOR DELETE TO authenticated 
    USING (public.is_super_admin());
