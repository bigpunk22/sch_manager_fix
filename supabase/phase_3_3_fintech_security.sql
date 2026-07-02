-- ============================================================================
-- Melora School Management SaaS - Phase 3.3 Fintech and Billing Security Hardening
-- Target: Zero-Trust Payment Processing, SaaS Subscriptions Governance, 
--         Idempotency Protection, and Double-Ledger Prevention.
-- IDEMPOTENT MIGRATION SCRIPT
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Ensure idempotency support: Verify payments has a transaction_reference index
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_transaction_ref_school
ON public.payments (transaction_reference)
WHERE (transaction_reference IS NOT NULL AND transaction_reference <> '');

-- ----------------------------------------------------------------------------
-- 2. Hardened Billing Transaction Function: process_invoice_payment
-- Enforces:
--   - SET search_path = public to protect against search_path hijacking.
--   - Tenant isolation & cross-tenant query blocks.
--   - Role permissions validation (specifically 'finance.approve', 'finance:write' or 'finance.create').
--   - Absolute positive remittance checks.
--   - Active payment de-duplication (idempotency key / replay attack guard).
--   - Row-level lock (FOR UPDATE) to prevent concurrent race conditions.
--   - Automatic audit logging capture.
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
        RAISE EXCEPTION 'Access Denied: Operation requires valid active authentication session';
    END IF;

    -- Retrieve caller context details
    SELECT school_id INTO v_caller_school_id FROM public.users WHERE id = v_caller_id;

    -- 2. Tenant Isolation Assertion
    IF NOT public.is_super_admin(v_caller_id) THEN
        IF v_caller_school_id IS DISTINCT FROM p_school_id THEN
            RAISE EXCEPTION 'Access Denied: Tenant boundary violation';
        END IF;
    END IF;

    -- 3. Privilege Authorization & finance:write Permission Assertion
    IF NOT (
        public.is_super_admin(v_caller_id) OR 
        public.auth_has_permission('finance.approve') OR 
        public.auth_has_permission('finance.create') OR 
        public.auth_has_permission('finance:write')
    ) THEN
        RAISE EXCEPTION 'Access Denied: Insufficient authorization privileges (finance:write required)';
    END IF;

    -- 4. Replay Attack & Duplicate Payment Prevention (Idempotency Lock Checker)
    IF p_transaction_reference IS NOT NULL AND p_transaction_reference <> '' THEN
        SELECT * INTO v_payment 
        FROM public.payments
        WHERE transaction_reference = p_transaction_reference AND school_id = p_school_id;

        IF FOUND THEN
            -- Idempotent rebound: return previous record safely without creating double billing charges
            RETURN v_payment;
        END IF;
    END IF;

    -- 5. Validate User Reference Affiliation
    IF p_received_by IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM public.users 
            WHERE id = p_received_by AND (school_id = p_school_id OR public.is_super_admin(v_caller_id))
        ) THEN
            RAISE EXCEPTION 'Access Denied: Recipient cashier belongs to an unauthorized tenant';
        END IF;
    ELSE
        p_received_by := v_caller_id;
    END IF;

    -- 6. Enforce Positive Payment Bound Constraints
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Invalid Amount: Remittance must be greater than zero';
    END IF;

    -- 7. Lock and retrieve target invoice row to prevent transactional race conditions
    SELECT * INTO v_invoice 
    FROM public.invoices
    WHERE id = p_invoice_id AND school_id = p_school_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice reference % not found within target tenant %', p_invoice_id, p_school_id;
    END IF;

    -- Validate business state
    IF v_invoice.status = 'void' THEN
        RAISE EXCEPTION 'Action Denied: Cannot ledger payments against voided invoice';
    ELSIF v_invoice.status = 'paid' THEN
        RAISE EXCEPTION 'Action Denied: Invoice has already been marked completed/fully paid';
    END IF;

    -- Calculate outstanding remittance limit
    v_new_paid_amount := v_invoice.paid_amount + p_amount;
    IF v_new_paid_amount > v_invoice.total_amount THEN
        RAISE EXCEPTION 'Remittance amount of % exceeds outstanding invoice balance of %', p_amount, (v_invoice.total_amount - v_invoice.paid_amount);
    END IF;

    -- Determine status transitions
    IF v_new_paid_amount = v_invoice.total_amount THEN
        v_new_status := 'paid';
    ELSE
        v_new_status := 'partially_paid';
    END IF;

    -- 8. Record transaction payment row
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
        LOWER(p_payment_method),
        p_received_by,
        p_transaction_reference,
        'completed',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ) RETURNING * INTO v_payment;

    -- 9. Complete database ledger state balance
    UPDATE public.invoices
    SET 
        paid_amount = v_new_paid_amount,
        status = v_new_status,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_invoice_id;

    -- 10. Write precise Audit Logging Record
    INSERT INTO public.audit_logs (
        school_id,
        user_id,
        action,
        entity_name,
        entity_id,
        original_data,
        updated_data
    ) VALUES (
        p_school_id,
        v_caller_id,
        'PAYMENT_LEDGER_SUCCESS',
        'payments',
        v_payment.id,
        jsonb_build_object('invoice_id', p_invoice_id, 'previous_paid_amount', v_invoice.paid_amount, 'previous_status', v_invoice.status),
        jsonb_build_object('payment_id', v_payment.id, 'remitted_amount', p_amount, 'new_paid_amount', v_new_paid_amount, 'new_status', v_new_status, 'transaction_reference', p_transaction_reference)
    );

    RETURN v_payment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ----------------------------------------------------------------------------
-- 3. Hardened SaaS Tier Mutation Function: change_saas_tier
-- Enforces:
--   - SET search_path = public to protect against namespace injection.
--   - Tenant isolation & cross-tenant update validation.
--   - Role checks (requires school.edit or finance.approve).
--   - Pricing matrix truth from database instead of client values.
--   - Audit logging tracking.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.change_saas_tier(
    p_school_id UUID,
    p_tier VARCHAR
) RETURNS public.subscriptions AS $$
DECLARE
    v_caller_id UUID := auth.uid();
    v_caller_school_id UUID;
    v_sub public.subscriptions;
    v_plan_name VARCHAR;
    v_price NUMERIC;
    v_max_students INTEGER;
BEGIN
    -- 1. Ensure user is authenticated
    IF v_caller_id IS NULL THEN
        RAISE EXCEPTION 'Access Denied: Operation requires valid authentication';
    END IF;

    -- Retrieve caller context
    SELECT school_id INTO v_caller_school_id FROM public.users WHERE id = v_caller_id;

    -- 2. Tenant boundary assertion
    IF NOT public.is_super_admin(v_caller_id) THEN
        IF v_caller_school_id IS DISTINCT FROM p_school_id THEN
            RAISE EXCEPTION 'Access Denied: Tenant boundary violation';
        END IF;

        -- Check required permission keys
        IF NOT (
            public.auth_has_permission('school.edit') OR 
            public.auth_has_permission('finance.approve') OR 
            public.auth_has_permission('finance:write')
        ) THEN
            RAISE EXCEPTION 'Access Denied: Insufficient authorization privileges to alter subscription tier';
        END IF;
    END IF;

    -- 3. Solid Backend-driven Pricing Matrix (Prevent Client-Trusted Financial Values)
    v_plan_name := CASE p_tier
        WHEN 'BASIC' THEN 'starter'
        WHEN 'GROWTH' THEN 'grow'
        WHEN 'ENTERPRISE' THEN 'enterprise'
        ELSE LOWER(p_tier)
    END;

    v_price := CASE v_plan_name
        WHEN 'starter' THEN 49.00
        WHEN 'grow' THEN 149.00
        WHEN 'enterprise' THEN 499.00
        ELSE 49.00
    END;

    v_max_students := CASE v_plan_name
        WHEN 'starter' THEN 200
        WHEN 'grow' THEN 1000
        WHEN 'enterprise' THEN 5000
        ELSE 200
    END;

    -- 4. Update the subscription with row lock protection safety
    UPDATE public.subscriptions
    SET 
        plan_name = v_plan_name,
        price_per_month = v_price,
        max_students_limit = v_max_students,
        updated_at = CURRENT_TIMESTAMP
    WHERE school_id = p_school_id
    RETURNING * INTO v_sub;

    -- If no subscription existed, initialize a new secure subscription
    IF NOT FOUND THEN
        INSERT INTO public.subscriptions (
            school_id,
            plan_name,
            status,
            start_date,
            end_date,
            price_per_month,
            max_students_limit
        ) VALUES (
            p_school_id,
            v_plan_name,
            'active',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP + INTERVAL '1 month',
            v_price,
            v_max_students
        ) RETURNING * INTO v_sub;
    END IF;

    -- 5. Secure Audit Logging entry
    INSERT INTO public.audit_logs (
        school_id,
        user_id,
        action,
        entity_name,
        entity_id,
        updated_data
    ) VALUES (
        p_school_id,
        v_caller_id,
        'SAAS_TIER_CHANGED',
        'subscriptions',
        v_sub.id,
        jsonb_build_object('plan_name', v_plan_name, 'price_per_month', v_price, 'max_students_limit', v_max_students)
    );

    RETURN v_sub;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
