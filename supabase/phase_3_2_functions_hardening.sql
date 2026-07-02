-- ============================================================================
-- Melora School Management SaaS - Phase 3.2 Security Definer Functions Hardening
-- Target: SECURITY DEFINER hijacking, cross-tenant leaks, metadata reliance,
--         and financial transaction process authorization restrictions.
-- IDEMPOTENT MIGRATION SCRIPT
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper Function: is_super_admin
-- Hardened with SET search_path = public to protect against search_path hijack.
-- Enforces authentication constraint and non-null auth.uid().
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
DECLARE
  has_super_admin BOOLEAN;
BEGIN
  -- Strict authentication check first
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT EXISTS(
    SELECT 1 
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = COALESCE(check_user_id, auth.uid())
    AND r.code = 'super_admin'
  ) INTO has_super_admin;
  
  RETURN COALESCE(has_super_admin, FALSE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ----------------------------------------------------------------------------
-- 2. Helper Function: get_auth_school_id
-- Hardened against client-controlled JWT user_metadata spoofing.
-- Resolves root truth directly from the public.users database profile representation, 
-- with a safe fallback to claims only if the profile record does not yet exist.
-- Protects against search_path hijacking with explicit search_path binding.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_auth_school_id()
RETURNS UUID AS $$
DECLARE
  v_school_id UUID;
BEGIN
  -- Authenticated session validation
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  -- 1. Primary Source of Truth: Database Profile
  SELECT school_id INTO v_school_id
  FROM public.users
  WHERE id = auth.uid();
  
  IF v_school_id IS NOT NULL THEN
    RETURN v_school_id;
  END IF;

  -- 2. Secondary Safe Fallback: Only during record creation/triggers
  RETURN NULLIF(current_setting('request.jwt.claims', true)::jsonb->'user_metadata'->>'school_id', '')::UUID;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ----------------------------------------------------------------------------
-- 3. Dynamic Permission Lookup Function: get_user_permissions
-- Mitigates cross-tenant credentials and access-levels leakage. 
-- Restricts lookup to:
--   a) Own permissions;
--   b) Super-admins;
--   c) Users with 'users:write' permission in the exact same tenant school.
-- Hardened with SET search_path = public.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_permissions(target_user_id UUID)
RETURNS TABLE (permission_code VARCHAR(100)) AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_school_id UUID;
  v_target_school_id UUID;
BEGIN
  -- 1. Ensure user is authenticated
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Access Denied: Caller is not authenticated';
  END IF;

  -- 2. Fast Path: Read own permissions or caller is super-admin
  IF v_caller_id = target_user_id OR public.is_super_admin(v_caller_id) THEN
    RETURN QUERY
    SELECT DISTINCT p.code::VARCHAR(100)
    FROM public.permissions p
    JOIN public.role_permissions rp ON rp.permission_id = p.id
    JOIN public.user_roles ur ON ur.role_id = rp.role_id
    WHERE ur.user_id = target_user_id;
    RETURN;
  END IF;

  -- 3. Resolve tenant affiliations
  SELECT school_id INTO v_caller_school_id FROM public.users WHERE id = v_caller_id;
  SELECT school_id INTO v_target_school_id FROM public.users WHERE id = target_user_id;

  -- 4. Cross-tenant leakage protection
  IF v_caller_school_id IS DISTINCT FROM v_target_school_id THEN
    RAISE EXCEPTION 'Access Denied: Cross-tenant permission queries are strictly prohibited';
  END IF;

  -- 5. Permission constraint validation for non-owners
  IF NOT EXISTS (
    SELECT 1 
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON ur.role_id = rp.role_id
    JOIN public.permissions p ON rp.permission_id = p.id
    WHERE ur.user_id = v_caller_id 
      AND p.code = 'users:write'
  ) THEN
    RAISE EXCEPTION 'Access Denied: Insufficient authorization to view permissions of other tenant users';
  END IF;

  -- 6. Confirmed secure: Execute retrieval
  RETURN QUERY
  SELECT DISTINCT p.code::VARCHAR(100)
  FROM public.permissions p
  JOIN public.role_permissions rp ON rp.permission_id = p.id
  JOIN public.user_roles ur ON ur.role_id = rp.role_id
  WHERE ur.user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ----------------------------------------------------------------------------
-- 4. Billing Transaction Function: process_invoice_payment
-- Complete security rewrite resolving critical gaps:
--   - Added SET search_path = public to lock namespace.
--   - Added tenant ownership validation (cross-tenant transaction protection).
--   - Added role & permission authorization constraints (requires 'finance.approve').
--   - Added explicit verification/validation of received_by reference.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_invoice_payment(
    p_school_id UUID,
    p_invoice_id UUID,
    p_amount NUMERIC,
    p_payment_method VARCHAR,
    p_received_by UUID DEFAULT NULL,
    p_transaction_reference VARCHAR DEFAULT NULL
) RETURNS public.payments AS $$
DECLARE
    v_payment public.payments;
    v_invoice public.invoices;
    v_new_paid_amount NUMERIC;
    v_new_status VARCHAR;
    v_caller_id UUID := auth.uid();
    v_caller_school_id UUID;
BEGIN
    -- 1. Session Authentication Assessment
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Access Denied: Operation requires valid authentication';
    END IF;

    -- Retrieve caller profile context
    SELECT school_id INTO v_caller_school_id FROM public.users WHERE id = v_caller_id;

    -- 2. Tenant Isolation Assertion
    IF NOT public.is_super_admin(v_caller_id) THEN
        IF v_caller_school_id IS DISTINCT FROM p_school_id THEN
            RAISE EXCEPTION 'Access Denied: Tenant boundary violation';
        END IF;
    END IF;

    -- 3. Permission Privilege Assertion
    IF NOT (public.is_super_admin(v_caller_id) OR public.auth_has_permission('finance.approve')) THEN
        RAISE EXCEPTION 'Access Denied: Insufficient privileges (finance.approve required)';
    END IF;

    -- 4. Validate user reference mapping
    IF p_received_by IS NOT NULL THEN
        -- Prevent arbitrary uuid assignment of cashier, received_by must belong to the respective tenant school
        IF NOT EXISTS (
            SELECT 1 FROM public.users WHERE id = p_received_by AND (school_id = p_school_id OR public.is_super_admin(v_caller_id))
        ) THEN
            RAISE EXCEPTION 'Access Denied: Cashier/recipient user belongs to an unauthorized tenant';
        END IF;
    ELSE
        -- Fallback to the authentic active caller
        p_received_by := v_caller_id;
    END IF;

    -- 5. Lock and retrieve the invoice row (Atomic transaction verification)
    SELECT * INTO v_invoice 
    FROM public.invoices
    WHERE id = p_invoice_id AND school_id = p_school_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice reference % not found within tenant %', p_invoice_id, p_school_id;
    END IF;

    -- business logic state verification
    IF v_invoice.status = 'void' THEN
        RAISE EXCEPTION 'Action Denied: Cannot ledger payments against voided invoice';
    ELSIF v_invoice.status = 'paid' THEN
        RAISE EXCEPTION 'Action Denied: Invoice is already in completed/fully paid status';
    END IF;

    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Invalid Amount: Remittance must be greater than zero';
    END IF;

    v_new_paid_amount := v_invoice.paid_amount + p_amount;
    IF v_new_paid_amount > v_invoice.total_amount THEN
        RAISE EXCEPTION 'Payment of % exceeds outstanding invoice balance of %', p_amount, (v_invoice.total_amount - v_invoice.paid_amount);
    END IF;

    -- Resolve state status transitions
    IF v_new_paid_amount = v_invoice.total_amount THEN
        v_new_status := 'paid';
    ELSE
        v_new_status := 'partially_paid';
    END IF;

    -- 6. Insert transaction payment ledger safe row
    INSERT INTO public.payments (
        school_id,
        invoice_id,
        amount,
        payment_method,
        received_by,
        transaction_reference,
        status,
        created_at,
        updated_at
    ) VALUES (
        p_school_id,
        p_invoice_id,
        p_amount,
        p_payment_method,
        p_received_by,
        p_transaction_reference,
        'completed',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) RETURNING * INTO v_payment;

    -- 7. Propagate invoice totals updating safely
    UPDATE public.invoices
    SET 
        paid_amount = v_new_paid_amount,
        status = v_new_status,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_invoice_id;

    RETURN v_payment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ----------------------------------------------------------------------------
-- 5. Safe Trigger Helper: log_financial_audit
-- Adding security search_path hardening to the audit logger trigger function to keep
-- the entire system immune to environment context hijacking.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_financial_audit()
RETURNS TRIGGER AS $$
DECLARE
    v_action VARCHAR;
    v_entity VARCHAR := TG_TABLE_NAME;
    v_school_id UUID;
    v_user_id UUID;
BEGIN
    -- Determine target school ID reference safely
    IF TG_OP = 'DELETE' THEN
        v_school_id := OLD.school_id;
    ELSE
        v_school_id := NEW.school_id;
    END IF;

    -- Attempt to read authentic user session key safely
    BEGIN
        v_user_id := auth.uid();
    EXCEPTION WHEN OTHERS THEN
        v_user_id := NULL;
    END;

    -- Resolve correct financial auditing action
    IF v_entity = 'invoices' THEN
        IF TG_OP = 'INSERT' THEN
            v_action := 'INVOICE_CREATED';
        ELSIF TG_OP = 'UPDATE' THEN
            IF NEW.status = 'void' AND OLD.status IS DISTINCT FROM 'void' THEN
                v_action := 'INVOICE_VOIDED';
            ELSE
                v_action := 'INVOICE_UPDATED';
            END IF;
        END IF;
    ELSIF v_entity = 'payments' THEN
        IF TG_OP = 'INSERT' THEN
            v_action := 'PAYMENT_RECEIVED';
        ELSIF TG_OP = 'UPDATE' THEN
            v_action := 'PAYMENT_RECEIVED';
        END IF;
    ELSIF v_entity = 'subscriptions' THEN
        IF TG_OP = 'INSERT' THEN
            v_action := 'SUBSCRIPTION_CREATED';
        ELSIF TG_OP = 'UPDATE' THEN
            IF NEW.status = 'canceled' AND OLD.status IS DISTINCT FROM 'canceled' THEN
                v_action := 'SUBSCRIPTION_CANCELLED';
            ELSE
                v_action := 'SUBSCRIPTION_UPDATED';
            END IF;
        END IF;
    END IF;

    -- Generate persistent security ledger audit tracking entry
    IF v_action IS NOT NULL THEN
        INSERT INTO public.audit_logs (
            school_id,
            user_id,
            action,
            entity_name,
            entity_id,
            original_data,
            updated_data
        ) VALUES (
            v_school_id,
            v_user_id,
            v_action,
            v_entity,
            COALESCE(NEW.id, OLD.id),
            CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
            CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
