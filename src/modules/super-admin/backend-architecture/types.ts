/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Domain-level type declarations matching the production-grade PostgreSQL Schema.
 * Includes complete state structures, payload definitions, and strict validation types.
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
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export interface User {
  id: string;
  schoolId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicYear {
  id: string;
  schoolId: string;
  displayName: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  isActive: boolean;
  createdAt: string;
}

export interface AcademicPeriod {
  id: string;
  schoolId: string;
  academicYearId: string;
  displayName: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'CLOSED';
  createdAt: string;
}

export interface Class {
  id: string;
  schoolId: string;
  name: string;
  gradeLevel: string;
  roomNumber?: string;
  maxCapacity: number;
  createdAt: string;
}

export interface Student {
  id: string;
  schoolId: string;
  userId?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  enrollmentStatus: 'ENROLLED' | 'GRADUATED' | 'SUSPENDED';
  classId?: string;
  admissionNumber: string;
  createdAt: string;
}

export interface Score {
  id: string;
  schoolId: string;
  studentId: string;
  academicPeriodId: string;
  subject: string;
  assessmentType: 'EXAM' | 'TEST' | 'HOMEWORK' | 'PROJECT';
  pointsEarned: number;
  maxPoints: number;
  recordedBy: string; // User ID
  isPublished: boolean;
  createdAt: string;
}

export type InvoiceStatus = 'DRAFT' | 'GENERATED' | 'SENT' | 'GRACE' | 'PAID' | 'OVERDUE' | 'SUSPENDED' | 'PENDING';

export interface Invoice {
  id: string;
  schoolId: string;
  academicPeriod: string;
  totalStudents: number;
  pricePerStudent: number;
  totalAmount: number;
  status: InvoiceStatus;
  graceUntil?: string;
  sentAt?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  schoolId: string;
  invoiceId: string;
  amount: number;
  method: 'WIRE_TRANSFER' | 'MOBILE_MONEY' | 'CREDIT_CARD' | 'CASH';
  referenceNumber: string;
  verifiedBy?: string; // User ID (staff member)
  verifiedAt?: string;
  createdAt: string;
}

export type PaymentInstructionScope = 'global' | 'school' | 'invoice';
export type PaymentInstructionType = 'momo' | 'bank' | 'link' | 'cash';

export interface PaymentInstruction {
  id: string;
  schoolId: string;
  scope: PaymentInstructionScope;
  scopeId?: string;
  type: PaymentInstructionType;
  title: string;
  details: string;
  isActive: boolean;
  createdAt: string;
  version: number;
}

export type AuditLogActorType = 'super_admin' | 'system' | 'school_admin';
export type AuditLogTargetType = 'school' | 'invoice' | 'user' | 'payment' | 'instruction';

export interface AuditLog {
  id: string;
  schoolId: string;
  actorType: AuditLogActorType;
  actorId: string;
  action: string;
  targetType: AuditLogTargetType;
  targetId: string;
  details: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

/**
 * Event-driven system interfaces
 */
export type ServiceEventName = 
  | 'SCHOOL_CREATED'
  | 'INVOICE_GENERATED'
  | 'PAYMENT_CONFIRMED'
  | 'GRACE_STARTED'
  | 'SCHOOL_SUSPENDED'
  | 'RESULT_PUBLISHED';

export interface ServiceEventPayload {
  id: string;
  eventName: ServiceEventName;
  schoolId: string;
  actorType:   AuditLogActorType;
  actorId: string;
  targetType: AuditLogTargetType;
  targetId: string;
  details: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}
