/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Invoice, InvoiceStatus, School, BillingState } from '../types';
import { eventService } from './eventService';
import { paymentInstructionService } from './paymentInstructionService';
import { billingRepository } from '../../../features/billing/api/billingRepository';
import { supabaseClient } from '../../../lib/supabase/client';

let cachedSchools: School[] = [];
let cachedInvoices: Invoice[] = [];
let schoolsLoaded = false;
let invoicesLoaded = false;

// Trigger background load
const initLoad = async () => {
  try {
    if (supabaseClient) {
      // Load schools
      const { data: schoolsData, error: schoolsErr } = await supabaseClient
        .from('schools')
        .select('*');
      if (!schoolsErr && schoolsData) {
        cachedSchools = schoolsData.map((row: any) => ({
          id: row.id,
          code: row.subdomain ? row.subdomain.toUpperCase() : 'SCHOOL',
          name: row.name,
          status: (row.status?.toUpperCase() || 'ACTIVE') as BillingState,
          studentCount: row.settings?.studentCount || 100,
          lastPaymentDate: row.settings?.lastPaymentDate,
          graceStartedAt: row.settings?.graceStartedAt
        }));
        schoolsLoaded = true;
      }

      // Load invoices
      cachedInvoices = await billingRepository.getInvoices();
      invoicesLoaded = true;
    }
  } catch (err) {
    console.error('Error preloading billing cache:', err);
  }
};

initLoad();

export const billingService = {
  getSchools: (): School[] => {
    if (!schoolsLoaded) {
      initLoad();
    }
    return cachedSchools;
  },

  getInvoices: (): Invoice[] => {
    if (!invoicesLoaded) {
      initLoad();
    }
    return cachedInvoices;
  },

  saveInvoices: (invoices: Invoice[]) => {
    cachedInvoices = invoices;
    billingRepository.saveInvoices(invoices).catch(err => {
      console.error('Error saving invoices asynchronously:', err);
    });
  },

  saveSchools: (schools: School[]) => {
    cachedSchools = schools;
    if (!supabaseClient) return;
    
    // Save schools state asynchronously
    for (const s of schools) {
      const payload = {
        name: s.name,
        status: s.status.toLowerCase(),
        settings: {
          studentCount: s.studentCount,
          lastPaymentDate: s.lastPaymentDate,
          graceStartedAt: s.graceStartedAt
        },
        updated_at: new Date().toISOString()
      };

      supabaseClient
        .from('schools')
        .update(payload)
        .eq('id', s.id)
        .then(({ error }) => {
          if (error) {
            console.error('Error updating school setting in Supabase:', error);
          }
        });
    }
  },

  /**
   * 1. Dynamic Active Students Counting & Invoice Generation
   */
  generateInvoice: async (schoolId: string, students: number, rate: number, period: string, initialStatus: InvoiceStatus = 'DRAFT'): Promise<Invoice> => {
    if (students <= 0) {
      throw new Error('Validation Failed: Student headcount must be greater than zero.');
    }

    const snapshottedInstructions = paymentInstructionService.resolveInstructionsForInvoice(schoolId);

    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      schoolId,
      academicPeriod: period,
      totalStudents: students,
      pricePerStudent: rate,
      totalAmount: students * rate,
      status: initialStatus,
      createdAt: new Date().toISOString(),
      paymentInstructions: snapshottedInstructions
    };

    const savedInvoice = await billingRepository.saveInvoice(newInvoice);

    // Update local cache
    cachedInvoices = [savedInvoice, ...cachedInvoices.filter(i => i.id !== savedInvoice.id)];

    // Event system trigger
    await eventService.dispatchEvent('INVOICE_GENERATED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'invoice',
      targetId: savedInvoice.id,
      details: `Generated ${savedInvoice.status} billing invoice ${savedInvoice.id} for term ${period}. Base amount: $${savedInvoice.totalAmount.toLocaleString()}`,
      metadata: { totalAmount: savedInvoice.totalAmount, count: students, period }
    });

    return savedInvoice;
  },

  /**
   * 2. Send Invoice to Tenant
   */
  sendInvoice: async (invoiceId: string): Promise<Invoice> => {
    const idx = cachedInvoices.findIndex(i => i.id === invoiceId);
    if (idx === -1) throw new Error('Invoice not found.');

    const invoice = { ...cachedInvoices[idx] };
    if (invoice.status !== 'DRAFT' && invoice.status !== 'GENERATED') {
      throw new Error(`Invalid State Transition: Cannot send invoice from state ${invoice.status}`);
    }

    invoice.status = 'SENT';
    invoice.sentAt = new Date().toISOString();

    const saved = await billingRepository.saveInvoice(invoice);

    // Update local cache
    cachedInvoices[idx] = saved;

    // Event trigger
    await eventService.dispatchEvent('INVOICE_SENT', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'invoice',
      targetId: invoiceId,
      details: `Dispatched terms statement billing ${invoiceId} to school ${invoice.schoolId}. Payment windows triggered.`,
      metadata: { invoiceId, schoolId: invoice.schoolId }
    });

    return saved;
  },

  /**
   * 3. Start GRACE Period State
   */
  startGracePeriod: async (invoiceId: string, durationDays: number = 7): Promise<Invoice> => {
    const invoiceIdx = cachedInvoices.findIndex(i => i.id === invoiceId);
    if (invoiceIdx === -1) throw new Error('Invoice not found.');

    const invoice = { ...cachedInvoices[invoiceIdx] };
    if (invoice.status === 'PAID') {
      throw new Error(`Invalid Transition: Invoice ${invoiceId} is already paid.`);
    }

    invoice.status = 'GRACE';
    const graceExpiry = new Date();
    graceExpiry.setDate(graceExpiry.getDate() + durationDays);
    invoice.graceUntil = graceExpiry.toISOString();

    const saved = await billingRepository.saveInvoice(invoice);
    cachedInvoices[invoiceIdx] = saved;

    // Sync corresponding school's state
    const schoolIdx = cachedSchools.findIndex(s => s.id === invoice.schoolId);
    if (schoolIdx !== -1) {
      cachedSchools[schoolIdx].status = 'GRACE';
      cachedSchools[schoolIdx].graceStartedAt = new Date().toISOString();
      billingService.saveSchools(cachedSchools);
    }

    // Dispatch event
    await eventService.dispatchEvent('GRACE_STARTED', {
      actorType: 'system',
      actorId: 'billing-engine',
      targetType: 'school',
      targetId: invoice.schoolId,
      details: `Grace payment term initiated for ${invoice.schoolId}. School features remain active until ${graceExpiry.toLocaleDateString()}.`,
      metadata: { invoiceId, expireAt: invoice.graceUntil }
    });

    return saved;
  },

  /**
   * 4. Auto-enforcement clock
   */
  checkAndEnforceGraceExpirations: async (): Promise<{ expiredCount: number }> => {
    let expiredCount = 0;
    const now = new Date();

    for (let i = 0; i < cachedInvoices.length; i++) {
      const inv = { ...cachedInvoices[i] };
      if (inv.status === 'GRACE' && inv.graceUntil && new Date(inv.graceUntil) < now) {
        inv.status = 'SUSPENDED';
        expiredCount++;

        const saved = await billingRepository.saveInvoice(inv);
        cachedInvoices[i] = saved;

        // Sync school
        const schoolIdx = cachedSchools.findIndex(s => s.id === inv.schoolId);
        if (schoolIdx !== -1) {
          cachedSchools[schoolIdx].status = 'SUSPENDED';
          billingService.saveSchools(cachedSchools);
        }

        // Trigger transition events
        await eventService.dispatchEvent('GRACE_EXPIRED', {
          actorType: 'system',
          actorId: 'cron-daemon',
          targetType: 'invoice',
          targetId: inv.id,
          details: `Grace billing limits expired for Invoice ${inv.id}. Moving to SUSPENDED state.`,
          metadata: { graceUntil: inv.graceUntil }
        });

        await eventService.dispatchEvent('SCHOOL_SUSPENDED', {
          actorType: 'system',
          actorId: 'enforcement-module',
          targetType: 'school',
          targetId: inv.schoolId,
          details: `School node ${inv.schoolId} access suspended due to unpaid term collections.`,
          metadata: { invoiceId: inv.id }
        });
      }
    }

    return { expiredCount };
  },

  /**
   * 5. Administrative Overrides & Operations
   */
  updateInvoiceStatus: async (invoiceId: string, status: InvoiceStatus): Promise<Invoice> => {
    const idx = cachedInvoices.findIndex(i => i.id === invoiceId);
    if (idx === -1) throw new Error('Invoice not found.');

    const previous = cachedInvoices[idx].status;
    const invoice = { ...cachedInvoices[idx], status };

    const saved = await billingRepository.saveInvoice(invoice);
    cachedInvoices[idx] = saved;

    await eventService.dispatchEvent('SUPER_ADMIN_OVERRIDE', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'invoice',
      targetId: invoiceId,
      details: `Administrator manually transitioned Invoice ${invoiceId} state from ${previous} to ${status}.`,
      metadata: { previous, next: status }
    });

    return saved;
  },

  /**
   * 6. Confirm payment and restore school
   */
  confirmPayment: async (invoiceId: string, actorId: string = 'sa-core', actorType: 'super_admin' | 'school_admin' = 'super_admin'): Promise<Invoice> => {
    const invoiceIdx = cachedInvoices.findIndex(i => i.id === invoiceId);
    if (invoiceIdx === -1) throw new Error('Invoice not found.');

    const invoice = { ...cachedInvoices[invoiceIdx] };
    if (invoice.status === 'PAID') {
      throw new Error(`Invalid Trigger: Invoice ${invoiceId} is already recorded as fully paid.`);
    }

    const previousStatus = invoice.status;
    invoice.status = 'PAID';
    invoice.paidAt = new Date().toISOString();

    const saved = await billingRepository.saveInvoice(invoice);
    cachedInvoices[invoiceIdx] = saved;

    // Reactivate corresponding school automatic mapping
    const schoolIdx = cachedSchools.findIndex(s => s.id === invoice.schoolId);
    let schoolName = invoice.schoolId;
    if (schoolIdx !== -1) {
      schoolName = cachedSchools[schoolIdx].name;
      const oldSchoolStatus = cachedSchools[schoolIdx].status;
      cachedSchools[schoolIdx].status = 'ACTIVE';
      cachedSchools[schoolIdx].graceStartedAt = undefined;
      cachedSchools[schoolIdx].lastPaymentDate = new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
      billingService.saveSchools(cachedSchools);

      // School Reactivated event
      if (oldSchoolStatus !== 'ACTIVE') {
        await eventService.dispatchEvent('SCHOOL_REACTIVATED', {
          actorType,
          actorId,
          targetType: 'school',
          targetId: invoice.schoolId,
          details: `School portal access restored for ${schoolName}. Features active.`,
          metadata: { oldState: oldSchoolStatus, invoiceId }
        });
      }
    }

    // Invoice collection logged
    await eventService.dispatchEvent('PAYMENT_CONFIRMED', {
      actorType,
      actorId,
      targetType: 'invoice',
      targetId: invoiceId,
      details: `Wire payment of $${invoice.totalAmount.toLocaleString()} confirmed for Invoice ${invoiceId} (${schoolName}).`,
      metadata: { amount: invoice.totalAmount, previousStatus }
    });

    return saved;
  }
};
