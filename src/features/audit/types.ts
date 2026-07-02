/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Enumeration representing the complete spectrum of auditable compliance actions.
 * Extensively covers critical system paths under SOC2 compliance targets.
 */
export enum AuditAction {
  LOGIN = 'login',
  LOGOUT = 'logout',
  STUDENT_CREATED = 'student:created',
  STUDENT_UPDATED = 'student:updated',
  STUDENT_DELETED = 'student:deleted',
  ROLE_CREATED = 'role:created',
  ROLE_UPDATED = 'role:updated',
  ROLE_DELETED = 'role:deleted',
  ROLE_MODIFIED = 'role:modified',
  INVOICE_GENERATED = 'invoice:generated',
  INVOICE_EDITED = 'invoice:edited',
  INVOICE_PAYMENT = 'invoice:payment',
  ATTENDANCE_SUBMITTED = 'attendance:submitted',
  SCORES_APPROVED = 'scores:approved',
  BILLING_STATUS_CHANGED = 'billing:status_changed',
  SCHOOL_SUSPENDED = 'school:suspended',
}

/**
 * Structural definition of an immutable Audit Log record.
 */
export interface AuditRecord {
  id: string;
  schoolId: string; // School identifier
  userId: string; // Actor identifier (the User)
  userName?: string; // Cache of the actor name for quick display
  action: AuditAction | string; // Type of high-security action executed
  entityName: string; // The underlying table or domain (e.g., 'students', 'invoices')
  entityId: string; // Unique primary key of the target entity
  oldValue: Record<string, any> | null; // Pre-transaction state properties
  newValue: Record<string, any> | null; // Post-transaction state properties
  ipAddress: string; // The network connection egress source tracking
  userAgent?: string; // The client web-browser metadata context
  createdAt: string; // High-precision system timestamp
}

/**
 * Filter payload used when querying audit chains.
 */
export interface AuditLogFilters {
  action?: AuditAction | string;
  entityName?: string;
  entityId?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}
