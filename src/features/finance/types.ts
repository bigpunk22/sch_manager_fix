/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping Student Invoices directly backed by database column schema.
 */
export interface DbInvoice {
  id: string; // school primary invoice UUID
  schoolId: string;
  studentId: string;
  totalAmount: number;
  paidAmount: number;
  status: 'PAID' | 'PARTIALLY_PAID' | 'UNPAID' | 'VOID';
  dueDate: string;
  createdAt: string;
}

/**
 * Interface mapping Student receipt records.
 */
export interface DbReceipt {
  id: string;
  schoolId: string;
  invoiceId: string;
  amountReceived: number;
  paymentMethod: 'CASH' | 'MOBILE_MONEY' | 'BANK_TRANSFER' | 'CARD';
  createdAt: string;
}
