/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FeeCategory = 'tuition' | 'pta' | 'transport' | 'hostel' | 'custom';

export interface FeeItem {
  id: string;
  schoolId: string;
  name: string;
  category: FeeCategory;
  amount: number;
  academicYearId: string;
  classId?: string; // If undefined, applies to all classes (or standard per student override)
  isMandatory: boolean;
  description?: string;
}

export type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'overdue';

export interface InvoiceItem {
  feeItemId: string;
  name: string;
  amount: number;
}

export interface Invoice {
  id: string;
  schoolId: string;
  invoiceNumber: string;
  studentId: string;
  classId: string;
  academicYearId: string;
  items: InvoiceItem[];
  totalAmount: number;
  discountAmount: number;
  netAmount: number; // totalAmount - discountAmount
  amountPaid: number;
  status: InvoiceStatus;
  dueDate: string;
  createdAt: string;
  deleted_at?: string;
}

export type PaymentMethod = 'cash' | 'transfer' | 'mobile_money';

export interface Payment {
  id: string;
  schoolId: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  paymentDate: string;
  recordedBy: string; // Staff ID
}

export interface Receipt {
  id: string;
  schoolId: string;
  receiptNumber: string;
  paymentId: string;
  invoiceId: string;
  studentId: string;
  amount: number;
  createdAt: string;
}

export interface TransportRoute {
  id: string;
  schoolId: string;
  name: string;
  costPerTerm: number;
  description?: string;
}

export interface StudentTransport {
  id: string; // Composite key: studentId_academicYearId
  schoolId: string;
  studentId: string;
  routeId: string;
  academicYearId: string;
}

export interface FinanceState {
  fees: FeeItem[];
  invoices: Invoice[];
  payments: Payment[];
  receipts: Receipt[];
  transportRoutes: TransportRoute[];
  studentTransports: StudentTransport[];
}
