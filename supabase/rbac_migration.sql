-- ============================================================================
-- Melora School Management SaaS - Dynamic RBAC Database Schema & Security
-- ============================================================================

-- 1. Create Base RBAC Tables
-- These tables enable multi-tenant dynamic role and permission management.

CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  category VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code VARCHAR(100) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, code)
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

-- ----------------------------------------------------------------------------
-- 2. Row Level Security Configuration for Multi-Tenant RBAC Protection
-- ----------------------------------------------------------------------------

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Permissions are globally readable by all authenticated users
CREATE POLICY permissions_read_policy ON public.permissions
  FOR SELECT TO authenticated USING (true);

-- Roles are isolated by school_id (users can only interact with roles inside their tenant)
CREATE POLICY roles_tenant_policy ON public.roles
  FOR ALL TO authenticated
  USING (school_id = public.get_auth_school_id() OR public.is_super_admin())
  WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- Role-permission bindings are bounded strictly by school context lookup
CREATE POLICY role_permissions_tenant_policy ON public.role_permissions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.roles r 
      WHERE r.id = role_permissions.role_id 
        AND (r.school_id = public.get_auth_school_id() OR public.is_super_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.roles r 
      WHERE r.id = role_permissions.role_id 
        AND (r.school_id = public.get_auth_school_id() OR public.is_super_admin())
    )
  );

-- User-role assignments are isolated via the mapped user's school context
CREATE POLICY user_roles_tenant_policy ON public.user_roles
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u 
      WHERE u.id = user_roles.user_id 
        AND (u.school_id = public.get_auth_school_id() OR public.is_super_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users u 
      WHERE u.id = user_roles.user_id 
        AND (u.school_id = public.get_auth_school_id() OR public.is_super_admin())
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Dynamic Permission Lookup Function
-- Optimized query resolved completely server-side via SQL compilation
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_permissions(target_user_id UUID)
RETURNS TABLE (permission_code VARCHAR(100)) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT p.code
  FROM public.permissions p
  JOIN public.role_permissions rp ON rp.permission_id = p.id
  JOIN public.user_roles ur ON ur.role_id = rp.role_id
  WHERE ur.user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
