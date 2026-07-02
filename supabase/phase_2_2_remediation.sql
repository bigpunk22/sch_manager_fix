-- ============================================================================
-- MELORA PRO — PHASE 2.2 REMEDIATION MIGRATION
-- FINANCIAL INTEGRITY & TRANSACTION SAFETY HARDENING
-- ============================================================================

-- ============================================================================
-- TASK 1 — PROTECT FINANCIAL HISTORY (FOREIGN KEY INTEGRITY ALTERATIONS)
-- ============================================================================

-- 1. Alter Invoices constraints so they cannot be destroyed on student or term cascading delete
ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_student_id_fkey;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_student_id_fkey 
  FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE RESTRICT;

ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_academic_period_id_fkey;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_academic_period_id_fkey 
  FOREIGN KEY (academic_period_id) REFERENCES public.academic_periods(id) ON DELETE RESTRICT;

-- 2. Alter Invoice Items invoice_id constraint to prevent cascading deletion from orphaned invoices
ALTER TABLE public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_invoice_id_fkey;
ALTER TABLE public.invoice_items ADD CONSTRAINT invoice_items_invoice_id_fkey 
  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE RESTRICT;

-- 3. Alter Payments constraint to protect the payment ledger if an invoice is ever attempted to be deleted
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_invoice_id_fkey;
ALTER TABLE public.payments ADD CONSTRAINT payments_invoice_id_fkey 
  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE RESTRICT;

-- 4. Alter Subscriptions constraint to prevent school cascading deletes from destroying billing subscriptions
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_school_id_fkey;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_school_id_fkey 
  FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE RESTRICT;

-- 5. Alter SaaS Invoices constraint to protect SaaS billing records on school deletions
ALTER TABLE public.saas_invoices DROP CONSTRAINT IF EXISTS saas_invoices_school_id_fkey;
ALTER TABLE public.saas_invoices ADD CONSTRAINT saas_invoices_school_id_fkey 
  FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE RESTRICT;


-- ============================================================================
-- TASK 4 — FINANCIAL SOFT DELETE MODEL & TRUNCATION SAFETY
-- ============================================================================

-- Add compliance columns to financial records
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS voided_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS voided_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS voided_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.saas_invoices ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.saas_invoices ADD COLUMN IF NOT EXISTS voided_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.saas_invoices ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE;

-- Trigger logic to prevent physical deletion of financial records
CREATE OR REPLACE FUNCTION public.prevent_physical_delete()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Physical delete is strictly forbidden on table % for accounting audit compliance. Use soft-delete (deleted_at, voided_at, or cancelled_at) instead.', TG_TABLE_NAME;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Register physical delete preventers
DROP TRIGGER IF EXISTS trg_prevent_delete_invoices ON public.invoices;
CREATE TRIGGER trg_prevent_delete_invoices
BEFORE DELETE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.prevent_physical_delete();

DROP TRIGGER IF EXISTS trg_prevent_delete_payments ON public.payments;
CREATE TRIGGER trg_prevent_delete_payments
BEFORE DELETE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.prevent_physical_delete();

DROP TRIGGER IF EXISTS trg_prevent_delete_subscriptions ON public.subscriptions;
CREATE TRIGGER trg_prevent_delete_subscriptions
BEFORE DELETE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.prevent_physical_delete();

DROP TRIGGER IF EXISTS trg_prevent_delete_saas_invoices ON public.saas_invoices;
CREATE TRIGGER trg_prevent_delete_saas_invoices
BEFORE DELETE ON public.saas_invoices
FOR EACH ROW EXECUTE FUNCTION public.prevent_physical_delete();


-- ============================================================================
-- TASK 3 — ATOMIC BILLING TRANSACTIONS (process_invoice_payment RPC)
-- ============================================================================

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
BEGIN
    -- Lock and retrieve the invoice to avoid race conditions
    SELECT * INTO v_invoice FROM public.invoices
    WHERE id = p_invoice_id AND school_id = p_school_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invoice with ID % and School ID % not found', p_invoice_id, p_school_id;
    END IF;

    -- Standard validation
    IF v_invoice.status = 'void' THEN
        RAISE EXCEPTION 'Cannot process payment on a voided/canceled invoice';
    ELSIF v_invoice.status = 'paid' THEN
        RAISE EXCEPTION 'Invoice is already fully paid';
    END IF;

    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Payment amount must be greater than zero';
    END IF;

    v_new_paid_amount := v_invoice.paid_amount + p_amount;
    IF v_new_paid_amount > v_invoice.total_amount THEN
        RAISE EXCEPTION 'Payment of % exceeds outstanding invoice balance of %', p_amount, (v_invoice.total_amount - v_invoice.paid_amount);
    END IF;

    -- Determine new status state
    IF v_new_paid_amount = v_invoice.total_amount THEN
        v_new_status := 'paid';
    ELSE
        v_new_status := 'partially_paid';
    END IF;

    -- Insert the payment ledger record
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

    -- Update the invoice totals and state
    UPDATE public.invoices
    SET 
        paid_amount = v_new_paid_amount,
        status = v_new_status,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_invoice_id;

    RETURN v_payment;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================================
-- TASK 5 — FINANCIAL AUDIT TRAIL
-- ============================================================================

CREATE OR REPLACE FUNCTION public.log_financial_audit()
RETURNS TRIGGER AS $$
DECLARE
    v_action VARCHAR;
    v_entity VARCHAR := TG_TABLE_NAME;
    v_school_id UUID;
    v_user_id UUID;
BEGIN
    -- Determine target school ID reference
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Map audit trigger to all tracked tables
DROP TRIGGER IF EXISTS trg_audit_invoices ON public.invoices;
CREATE TRIGGER trg_audit_invoices
AFTER INSERT OR UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.log_financial_audit();

DROP TRIGGER IF EXISTS trg_audit_payments ON public.payments;
CREATE TRIGGER trg_audit_payments
AFTER INSERT OR UPDATE ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.log_financial_audit();

DROP TRIGGER IF EXISTS trg_audit_subscriptions ON public.subscriptions;
CREATE TRIGGER trg_audit_subscriptions
AFTER INSERT OR UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.log_financial_audit();
