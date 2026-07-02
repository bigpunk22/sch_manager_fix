-- ============================================================================
-- MELORA PRO — PHASE 2.2 ROLLBACK MIGRATION
-- ============================================================================

-- 1. Remove track filters and triggers
DROP TRIGGER IF EXISTS trg_prevent_delete_invoices ON public.invoices;
DROP TRIGGER IF EXISTS trg_prevent_delete_payments ON public.payments;
DROP TRIGGER IF EXISTS trg_prevent_delete_subscriptions ON public.subscriptions;
DROP TRIGGER IF EXISTS trg_prevent_delete_saas_invoices ON public.saas_invoices;
DROP FUNCTION IF EXISTS public.prevent_physical_delete();

-- 2. Remove financial mutation automatic audit trigger configurations
DROP TRIGGER IF EXISTS trg_audit_invoices ON public.invoices;
DROP TRIGGER IF EXISTS trg_audit_payments ON public.payments;
DROP TRIGGER IF EXISTS trg_audit_subscriptions ON public.subscriptions;
DROP FUNCTION IF EXISTS public.log_financial_audit();

-- 3. Remove process_invoice_payment RPC function
DROP FUNCTION IF EXISTS public.process_invoice_payment(UUID, UUID, NUMERIC, VARCHAR, UUID, VARCHAR);

-- 4. Remove added compliance tracking columns
ALTER TABLE public.invoices DROP COLUMN IF EXISTS voided_at;
ALTER TABLE public.invoices DROP COLUMN IF EXISTS cancelled_at;

ALTER TABLE public.payments DROP COLUMN IF EXISTS voided_at;
ALTER TABLE public.payments DROP COLUMN IF EXISTS cancelled_at;

ALTER TABLE public.subscriptions DROP COLUMN IF EXISTS voided_at;
ALTER TABLE public.subscriptions DROP COLUMN IF EXISTS cancelled_at;

ALTER TABLE public.saas_invoices DROP COLUMN IF EXISTS deleted_at;
ALTER TABLE public.saas_invoices DROP COLUMN IF EXISTS voided_at;
ALTER TABLE public.saas_invoices DROP COLUMN IF EXISTS cancelled_at;

-- 5. Restore original foreign key ON DELETE CASCADE behaviors
ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_student_id_fkey;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_student_id_fkey 
  FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;

ALTER TABLE public.invoices DROP CONSTRAINT IF EXISTS invoices_academic_period_id_fkey;
ALTER TABLE public.invoices ADD CONSTRAINT invoices_academic_period_id_fkey 
  FOREIGN KEY (academic_period_id) REFERENCES public.academic_periods(id) ON DELETE CASCADE;

ALTER TABLE public.invoice_items DROP CONSTRAINT IF EXISTS invoice_items_invoice_id_fkey;
ALTER TABLE public.invoice_items ADD CONSTRAINT invoice_items_invoice_id_fkey 
  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE;

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_invoice_id_fkey;
ALTER TABLE public.payments ADD CONSTRAINT payments_invoice_id_fkey 
  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE;

ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_school_id_fkey;
ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_school_id_fkey 
  FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;

ALTER TABLE public.saas_invoices DROP CONSTRAINT IF EXISTS saas_invoices_school_id_fkey;
ALTER TABLE public.saas_invoices ADD CONSTRAINT saas_invoices_school_id_fkey 
  FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;
