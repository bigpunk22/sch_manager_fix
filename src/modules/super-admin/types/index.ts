/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BillingState = 'ACTIVE' | 'GRACE' | 'SUSPENDED' | 'OVERDUE';

export interface School {
  id: string;
  code: string; // 5 alphanumeric-character registration school code
  name: string;
  logoUrl?: string;
  status: BillingState;
  studentCount: number;
  lastPaymentDate?: string;
  graceStartedAt?: string;
}

// Full proper state transitions
export type InvoiceStatus = 'DRAFT' | 'GENERATED' | 'SENT' | 'GRACE' | 'PAID' | 'OVERDUE' | 'SUSPENDED' | 'PENDING';

export type PaymentInstructionScope = 'global' | 'school' | 'invoice';
export type PaymentInstructionType = 'momo' | 'bank' | 'link' | 'cash';

export interface PaymentInstruction {
  id: string;
  scope: PaymentInstructionScope;
  scopeId?: string; // Linked school ID or Invoice ID if not 'global'
  type: PaymentInstructionType;
  title: string;
  details: string;
  isActive: boolean;
  createdAt: string;
  version: number;
}

export interface Invoice {
  id: string;
  schoolId: string;
  academicPeriod: string;
  totalStudents: number;
  pricePerStudent: number;
  totalAmount: number;
  status: InvoiceStatus;
  createdAt: string;
  sentAt?: string;
  graceUntil?: string;
  paidAt?: string;
  // Snapshotted version-controlled payment instructions to avoid silent overwrites
  paymentInstructions?: PaymentInstruction[];
}

export interface SubscriptionState {
  schoolId: string;
  status: BillingState;
  reason?: string;
  updatedAt: string;
}

export type AuditLogActorType = 'super_admin' | 'system' | 'school_admin';
export type AuditLogTargetType = 'school' | 'invoice' | 'user' | 'payment' | 'instruction';

export interface AuditLog {
  id: string;
  actorType: AuditLogActorType;
  actorId: string;
  action: string; // e.g. INVOICE_GENERATED, PAYMENT_CONFIRMED
  targetType: AuditLogTargetType;
  targetId: string;
  details: string; // Human-readable historical summary
  metadata?: Record<string, any>;
  timestamp: string;
}
