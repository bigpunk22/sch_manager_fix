/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseClient } from '../../../lib/supabase/client';
import { Invoice, InvoiceStatus, School, PaymentInstruction } from '../../../modules/super-admin/types';

export const billingRepository = {
  // --- Subscriptions ---
  async getSubscriptions() {
    if (!supabaseClient) throw new Error('Supabase client is unavailable');
    const { data, error } = await supabaseClient
      .from('subscriptions')
      .select('*');
    if (error) throw error;
    return data;
  },

  async getSubscriptionForSchool(schoolId: string) {
    if (!supabaseClient) throw new Error('Supabase client is unavailable');
    const { data, error } = await supabaseClient
      .from('subscriptions')
      .select('*')
      .eq('school_id', schoolId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async saveSubscription(subscription: {
    school_id: string;
    plan_name: string;
    status: string;
    start_date: string;
    end_date: string;
    price_per_month: number;
    max_students_limit: number;
    billing_interval: string;
  }) {
    if (!supabaseClient) throw new Error('Supabase client is unavailable');
    const { data, error } = await supabaseClient
      .from('subscriptions')
      .upsert(subscription, { onConflict: 'school_id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  // --- SaaS Invoices ---
  async getInvoices(): Promise<Invoice[]> {
    if (!supabaseClient) return [];
    const { data, error } = await supabaseClient
      .from('saas_invoices')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error loading SaaS invoices:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      schoolId: row.school_id,
      academicPeriod: row.academic_period,
      totalStudents: row.total_students,
      pricePerStudent: Number(row.price_per_student),
      totalAmount: Number(row.total_amount),
      status: row.status as InvoiceStatus,
      createdAt: row.created_at,
      sentAt: row.sent_at,
      graceUntil: row.grace_until,
      paidAt: row.paid_at,
      paymentInstructions: row.payment_instructions || [],
    }));
  },

  async saveInvoices(invoices: Invoice[]): Promise<void> {
    if (!supabaseClient) return;
    for (const inv of invoices) {
      const payload = {
        id: inv.id.startsWith('inv-') && inv.id.length < 30 ? undefined : inv.id, // Avoid passing client temp ids if they are not uuid
        school_id: inv.schoolId,
        academic_period: inv.academicPeriod,
        total_students: inv.totalStudents,
        price_per_student: inv.pricePerStudent,
        total_amount: inv.totalAmount,
        status: inv.status,
        created_at: inv.createdAt,
        sent_at: inv.sentAt || null,
        paid_at: inv.paidAt || null,
        grace_until: inv.graceUntil || null,
        payment_instructions: inv.paymentInstructions || [],
      };

      const { error } = await supabaseClient
        .from('saas_invoices')
        .upsert(payload, { onConflict: 'id' });
      if (error) {
        console.error('Error saving invoice:', error);
      }
    }
  },

  async saveInvoice(inv: Invoice): Promise<Invoice> {
    if (!supabaseClient) throw new Error('Supabase client unavailable');
    
    const isGuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inv.id);
    
    const payload = {
      ...(isGuid ? { id: inv.id } : {}),
      school_id: inv.schoolId,
      academic_period: inv.academicPeriod,
      total_students: inv.totalStudents,
      price_per_student: inv.pricePerStudent,
      total_amount: inv.totalAmount,
      status: inv.status,
      created_at: inv.createdAt,
      sent_at: inv.sentAt || null,
      paid_at: inv.paidAt || null,
      grace_until: inv.graceUntil || null,
      payment_instructions: inv.paymentInstructions || []
    };

    const { data, error } = await supabaseClient
      .from('saas_invoices')
      .upsert(payload)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      schoolId: data.school_id,
      academicPeriod: data.academic_period,
      totalStudents: data.total_students,
      pricePerStudent: Number(data.price_per_student),
      totalAmount: Number(data.total_amount),
      status: data.status as InvoiceStatus,
      createdAt: data.created_at,
      sentAt: data.sent_at,
      paidAt: data.paid_at,
      graceUntil: data.grace_until,
      paymentInstructions: data.payment_instructions || [],
    };
  },

  // --- Payment Methods ---
  async getPaymentInstructions(): Promise<PaymentInstruction[]> {
    if (!supabaseClient) return [];
    
    const { data, error } = await supabaseClient
      .from('payment_methods')
      .select('*');

    if (error) {
      console.error('Error loading payment methods:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      scope: (row.school_id ? 'school' : 'global') as any,
      scopeId: row.school_id,
      type: (row.type === 'Bank Transfer' ? 'bank' : row.type === 'Mobile Money' ? 'momo' : row.type === 'Payment Link' ? 'link' : 'cash'),
      title: row.name,
      details: row.details?.details || '',
      isActive: row.is_active,
      createdAt: row.created_at,
      version: row.details?.version || 1
    }));
  },

  async savePaymentInstruction(inst: PaymentInstruction): Promise<PaymentInstruction> {
    if (!supabaseClient) throw new Error('Supabase client unavailable');

    const isGuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inst.id);
    
    const rawType = inst.type === 'bank' ? 'Bank Transfer' : inst.type === 'momo' ? 'Mobile Money' : inst.type === 'link' ? 'Payment Link' : 'Manual Instructions';

    const payload = {
      ...(isGuid ? { id: inst.id } : {}),
      school_id: inst.scope === 'school' ? inst.scopeId : null,
      type: rawType,
      name: inst.title,
      is_active: inst.isActive,
      details: {
        details: inst.details,
        version: inst.version
      }
    };

    const { data, error } = await supabaseClient
      .from('payment_methods')
      .upsert(payload)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      scope: (data.school_id ? 'school' : 'global') as any,
      scopeId: data.school_id,
      type: inst.type,
      title: data.name,
      details: data.details?.details || '',
      isActive: data.is_active,
      createdAt: data.created_at,
      version: data.details?.version || 1
    };
  }
};
