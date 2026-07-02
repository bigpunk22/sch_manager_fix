/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { DbInvoice, DbReceipt } from '../types';

/**
 * Service managing fee structures, invoicing state cycles, and receipts.
 */
export class FinanceApiService {
  /**
   * Fetch invoices issued under the active school context.
   */
  static async fetchInvoices(schoolId: string): Promise<DbInvoice[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('invoices')
        .select('*')
        .eq('school_id', schoolId);

      if (!error && data) {
        return data.map(item => this.mapDbToInvoice(item));
      }
    }

    const response = await apiInstance.get<DbInvoice[]>(`/schools/${schoolId}/invoices`);
    return response.data;
  }

  /**
   * Dispatch a payment receipt, updating the corresponding invoice status dynamically.
   */
  static async makePayment(schoolId: string, payload: Omit<DbReceipt, 'id' | 'createdAt' | 'schoolId'> & { transactionReference?: string }): Promise<DbReceipt> {
    // Input validation: enforce positive payment amounts, preventing arbitrary or negative client injections
    if (!payload.amountReceived || payload.amountReceived <= 0) {
      throw new Error('Validation Failed: Payment remittance must be greater than zero.');
    }
    if (!payload.invoiceId) {
      throw new Error('Validation Failed: A valid invoice ID is required.');
    }

    // Generate unique transaction reference for idempotency and replay protection if not provided
    const txRef = payload.transactionReference || `pay_tx_${payload.invoiceId}_${payload.amountReceived}_${Date.now()}`;

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .rpc('process_invoice_payment', {
          p_school_id: schoolId,
          p_invoice_id: payload.invoiceId,
          p_amount: payload.amountReceived,
          p_payment_method: payload.paymentMethod.toLowerCase(),
          p_received_by: null, // Resolves server-side to authenticated caller's uid
          p_transaction_reference: txRef,
        });

      if (error) {
        console.error('[FinanceApiService] RPC transaction error details:', error);
        throw new Error(`Failed to complete payment transaction: ${error.message}`);
      }

      if (data) {
        return this.mapDbToReceipt(data);
      }
    }

    const response = await apiInstance.post<DbReceipt>(`/schools/${schoolId}/payments`, {
      ...payload,
      transaction_reference: txRef
    });
    return response.data;
  }

  private static mapDbToInvoice(row: any): DbInvoice {
    return {
      id: row.id,
      schoolId: row.school_id,
      studentId: row.student_id,
      totalAmount: Number(row.total_amount),
      paidAmount: Number(row.paid_amount),
      status: row.status || 'UNPAID',
      dueDate: row.due_date,
      createdAt: row.created_at,
    };
  }

  private static mapDbToReceipt(row: any): DbReceipt {
    return {
      id: row.id,
      schoolId: row.school_id,
      invoiceId: row.invoice_id,
      amountReceived: Number(row.amount),
      paymentMethod: row.payment_method,
      createdAt: row.created_at,
    };
  }
}
