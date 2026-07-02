/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getFinanceState, saveFinanceState, FinanceModuleState } from './dbState';
import { FeeItem, Invoice, Payment, Receipt, TransportRoute, StudentTransport } from '../types';
import { usePlatform } from '../../../store';
import { AuditApiService } from '../../../features/audit/api/auditService';
import { AuditAction } from '../../../features/audit/types';

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const validateInvoiceTotals = (invoice: { items: { amount: number }[]; totalAmount: number; discountAmount: number; netAmount: number }) => {
  const computedTotal = invoice.items.reduce((sum, item) => sum + item.amount, 0);
  if (invoice.totalAmount !== computedTotal) {
    throw new Error(`Data Integrity Error: totalAmount (${invoice.totalAmount}) does not match cumulative sum of items (${computedTotal}).`);
  }
  if (invoice.discountAmount < 0) {
    throw new Error('Data Integrity Error: discountAmount cannot be negative.');
  }
  const expectedNet = invoice.totalAmount - invoice.discountAmount;
  if (invoice.netAmount !== expectedNet) {
    throw new Error(`Data Integrity Error: netAmount (${invoice.netAmount}) does not equal expected (totalAmount: ${invoice.totalAmount} - discountAmount: ${invoice.discountAmount} = ${expectedNet}).`);
  }
};

export const financeService = {
  // Fees
  useFees: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['fees', activeTenant?.id, academicYearId],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(400);
        const state = await getFinanceState(activeTenant.id);
        return state.fees?.filter((f) => f.academicYearId === academicYearId) || [];
      },
      enabled: !!activeTenant
    });
  },

  useAddFee: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async (fee: Omit<FeeItem, 'id'>) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(500);
        const state = await getFinanceState(activeTenant.id);
        const newFee: FeeItem = { ...fee, id: `FEE-${Math.floor(Math.random() * 10000)}` };
        state.fees = state.fees || [];
        state.fees.push(newFee);
        await saveFinanceState(activeTenant.id, state);
        return newFee;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['fees'] });
      },
    });
  },

  // Invoices
  useInvoices: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['invoices', activeTenant?.id, academicYearId],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(400);
        const state = await getFinanceState(activeTenant.id);
        return state.invoices?.filter((i) => i.academicYearId === academicYearId && !i.deleted_at) || [];
      },
      enabled: !!activeTenant
    });
  },

  useGenerateInvoices: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async (params: { classId?: string; studentIds?: string[]; academicYearId: string }) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(800);
        const state = await getFinanceState(activeTenant.id);
        const newInvoice: Invoice = {
          id: crypto.randomUUID(),
          schoolId: activeTenant.id,
          invoiceNumber: `INV/${new Date().getFullYear()}/${Math.floor(Math.random() * 10000)}`,
          studentId: params.studentIds ? params.studentIds[0] : 'STU-005',
          classId: params.classId || 'CLS-1A',
          academicYearId: params.academicYearId,
          items: [{ feeItemId: 'FEE-001', name: 'Standard Tuition', amount: 1500 }],
          totalAmount: 1500,
          discountAmount: 0,
          netAmount: 1500,
          amountPaid: 0,
          status: 'pending',
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          createdAt: new Date().toISOString(),
        };

        validateInvoiceTotals(newInvoice);

        state.invoices = state.invoices || [];
        state.invoices.push(newInvoice);
        await saveFinanceState(activeTenant.id, state);
        return newInvoice;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['invoices'] });
        queryClient.invalidateQueries({ queryKey: ['debtors'] });
        AuditApiService.logAction({
          action: AuditAction.INVOICE_GENERATED,
          entityName: 'invoices',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  // Payments
  usePayments: (invoiceId?: string) => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['payments', activeTenant?.id, invoiceId],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(400);
        const state = await getFinanceState(activeTenant.id);
        if (invoiceId) return state.payments?.filter((p) => p.invoiceId === invoiceId) || [];
        return state.payments || [];
      },
      enabled: !!activeTenant
    });
  },

  useSubmitPayment: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async (payment: Omit<Payment, 'id'>) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(600);
        const state = await getFinanceState(activeTenant.id);
        state.invoices = state.invoices || [];
        state.payments = state.payments || [];
        state.receipts = state.receipts || [];
        
        const invoice = state.invoices.find((i) => i.id === payment.invoiceId);
        if (!invoice) throw new Error('Invoice not found');
        const remaining = invoice.netAmount - invoice.amountPaid;
        if (payment.amount > remaining) {
          throw new Error('Payment exceeds outstanding balance');
        }

        const newPayment: Payment = { ...payment, id: crypto.randomUUID() };
        state.payments.push(newPayment);

        const newReceipt: Receipt = {
          id: crypto.randomUUID(),
          schoolId: payment.schoolId,
          receiptNumber: `RCT/${new Date().getFullYear()}/${Math.floor(Math.random()*10000)}`,
          paymentId: newPayment.id,
          invoiceId: invoice.id,
          studentId: payment.studentId,
          amount: payment.amount,
          createdAt: new Date().toISOString(),
        };
        state.receipts.push(newReceipt);

        invoice.amountPaid += payment.amount;
        if (invoice.amountPaid >= invoice.netAmount) {
          invoice.status = 'paid';
        } else if (invoice.amountPaid > 0) {
          invoice.status = 'partial';
        }

        await saveFinanceState(activeTenant.id, state);
        return newPayment;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['payments'] });
        queryClient.invalidateQueries({ queryKey: ['invoices'] });
        queryClient.invalidateQueries({ queryKey: ['receipts'] });
        queryClient.invalidateQueries({ queryKey: ['debtors'] });

        AuditApiService.logAction({
          action: AuditAction.INVOICE_PAYMENT,
          entityName: 'payments',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  // Receipts
  useReceipts: () => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['receipts', activeTenant?.id],
      queryFn: async () => {
         if (!activeTenant) return [];
         await delay(400);
         const state = await getFinanceState(activeTenant.id);
         return state.receipts || [];
      },
      enabled: !!activeTenant
    });
  },

  // Debtors
  useDebtors: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['debtors', activeTenant?.id, academicYearId],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(500);
        const state = await getFinanceState(activeTenant.id);
        const debtInvoices = (state.invoices || []).filter(
          (i) => i.academicYearId === academicYearId && ['pending', 'partial', 'overdue'].includes(i.status) && !i.deleted_at
        );
        return debtInvoices;
      },
      enabled: !!activeTenant
    });
  },

  // Transport
  useTransportRoutes: () => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['transportRoutes', activeTenant?.id],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(300);
        const state = await getFinanceState(activeTenant.id);
        return state.transportRoutes || [];
      },
      enabled: !!activeTenant
    });
  },

  useStudentTransports: () => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['studentTransports', activeTenant?.id],
      queryFn: async () => {
        if (!activeTenant) return [];
        await delay(300);
        const state = await getFinanceState(activeTenant.id);
        return state.studentTransports || [];
      },
      enabled: !!activeTenant
    });
  },

  useAssignTransport: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async (assignment: Omit<StudentTransport, 'id'>) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(500);
        const state = await getFinanceState(activeTenant.id);
        const st: StudentTransport = {
          ...assignment,
          id: `${assignment.studentId}_${assignment.academicYearId}`
        };
        state.studentTransports = (state.studentTransports || []).filter(x => x.id !== st.id);
        state.studentTransports.push(st);
        await saveFinanceState(activeTenant.id, state);
        return st;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ['studentTransports'] });
      }
    });
  },

  /**
   * Updates fields on an existing invoice, with SOC2 audit logging.
   */
  useUpdateInvoice: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async ({ id, updates }: { id: string; updates: Partial<Omit<Invoice, 'id' | 'schoolId'>> }) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(500);
        const state = await getFinanceState(activeTenant.id);
        let updated: Invoice | null = null;
        state.invoices = (state.invoices || []).map((i) => {
          if (i.id === id) {
            updated = { ...i, ...updates } as Invoice;
            validateInvoiceTotals(updated);
            return updated;
          }
          return i;
        });
        if (!updated) throw new Error('Invoice not found');
        await saveFinanceState(activeTenant.id, state);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['invoices'] });
        queryClient.invalidateQueries({ queryKey: ['debtors'] });

        AuditApiService.logAction({
          action: AuditAction.INVOICE_EDITED,
          entityName: 'invoices',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  /**
   * Soft deletes an invoice from active records.
   */
  useDeleteInvoice: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
      mutationFn: async (id: string) => {
        if (!activeTenant) throw new Error('No tenant');
        await delay(500);
        const state = await getFinanceState(activeTenant.id);
        let deleted: Invoice | null = null;
        state.invoices = (state.invoices || []).map((i) => {
          if (i.id === id) {
            deleted = { ...i, deleted_at: new Date().toISOString() };
            return deleted;
          }
          return i;
        });
        if (!deleted) throw new Error('Invoice not found');
        await saveFinanceState(activeTenant.id, state);
        return deleted;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['invoices'] });
        queryClient.invalidateQueries({ queryKey: ['debtors'] });
      },
    });
  }
};
