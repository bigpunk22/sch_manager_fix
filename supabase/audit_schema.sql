-- ============================================================================
-- Melora School Management SaaS - Immutable Compliance Audit Schema
-- ============================================================================

-- Create the append-only audit_logs table matching SOC2 / ISO 27001 requirements.
-- This schema represents high-integrity transaction trails tracking both system-wide and multi-tenant actions.

CREATE TABLE IF NOT EXISTS public.saas_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID REFERENCES public.schools(id) ON DELETE NO ACTION, -- Retain school_id reference even if cascade deleted for historic archival stability
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action VARCHAR(120) NOT NULL, -- e.g., 'student:create', 'invoice:completed', 'role:modified'
    entity_name VARCHAR(100) NOT NULL, -- e.g., 'students', 'invoices', 'users'
    entity_id VARCHAR(100) NOT NULL, -- Track the target ID as alphanumeric string to accommodate external references
    old_value JSONB DEFAULT NULL, -- Pre-action state vector
    new_value JSONB DEFAULT NULL, -- Post-action state vector
    ip_address VARCHAR(45) NOT NULL, -- IPv4 or IPv6 tracking
    user_agent TEXT, -- Detailed user-agent tracking for browser profile verification
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 1. Bulletproof PostgreSQL Immutability Triggers
-- ============================================================================

-- Function to raise exception on any UPDATE attempt
CREATE OR REPLACE FUNCTION public.raise_update_denied()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABILITY VETO: Update operations are strictly forbidden on audit logging tables.';
END;
$$ LANGUAGE plpgsql;

-- Function to raise exception on any DELETE attempt
CREATE OR REPLACE FUNCTION public.raise_delete_denied()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABILITY VETO: Delete operations are strictly forbidden on audit logging tables.';
END;
$$ LANGUAGE plpgsql;

-- Set before triggers to prevent updates
CREATE OR REPLACE TRIGGER trg_saas_audit_logs_restrict_update
BEFORE UPDATE ON public.saas_audit_logs
FOR EACH ROW EXECUTE FUNCTION public.raise_update_denied();

-- Set before triggers to prevent deletions
CREATE OR REPLACE TRIGGER trg_saas_audit_logs_restrict_delete
BEFORE DELETE ON public.saas_audit_logs
FOR EACH ROW EXECUTE FUNCTION public.raise_delete_denied();

-- ============================================================================
-- 2. Row Level Security (RLS) Configuration
-- ============================================================================

-- Explicitly enable RLS on the audit logs table
ALTER TABLE public.saas_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_audit_logs FORCE ROW LEVEL SECURITY; -- Enforce RLS policies for table owners too

-- Row level read capabilities bounded by active tenant context
CREATE POLICY select_audit_logs_tenant_isolation ON public.saas_audit_logs
    FOR SELECT
    TO authenticated
    USING (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- Row level write capabilities bounded by active tenant context
CREATE POLICY insert_audit_logs_tenant_isolation ON public.saas_audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (school_id = public.get_auth_school_id() OR public.is_super_admin());

-- Deny all update policies explicitly
CREATE POLICY update_audit_logs_deny ON public.saas_audit_logs
    FOR UPDATE
    TO authenticated
    USING (false)
    WITH CHECK (false);

-- Deny all delete policies explicitly
CREATE POLICY delete_audit_logs_deny ON public.saas_audit_logs
    FOR DELETE
    TO authenticated
    USING (false);

-- ============================================================================
-- 3. Query Optimization Indices
-- ============================================================================

-- Chronological sorting queries are standard for SOC2 compliance tools
CREATE INDEX IF NOT EXISTS idx_saas_audit_logs_chronological 
ON public.saas_audit_logs (school_id, created_at DESC);

-- Indexing by entity search for incident response auditing
CREATE INDEX IF NOT EXISTS idx_saas_audit_logs_entity 
ON public.saas_audit_logs (school_id, entity_name, entity_id);

-- Indexing actions for analytics and warning aggregation engines
CREATE INDEX IF NOT EXISTS idx_saas_audit_logs_action 
ON public.saas_audit_logs (school_id, action);
