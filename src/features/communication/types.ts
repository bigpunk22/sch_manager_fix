/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Supported message delivery channels.
 */
export enum CommunicationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
}

/**
 * Roles/segments that can receive communications within the multi-tenant SaaS.
 */
export enum RecipientGroup {
  PARENTS = 'PARENTS',
  TEACHERS = 'TEACHERS',
  STUDENTS = 'STUDENTS',
  STAFF = 'STAFF',
}

/**
 * Lifecycle transaction state of any sent or scheduled communication.
 */
export enum DeliveryStatus {
  SCHEDULED = 'SCHEDULED',
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

/**
 * Declares reusable, variable-interpolated message layouts linked to a school.
 */
export interface MessageTemplate {
  id: string; // Unique primary key UUID
  schoolId: string; // Associated school tenant UUID boundary
  name: string; // e.g. "Fee Overdue Reminder"
  channel: CommunicationChannel; // EMAIL | SMS | IN_APP
  subject?: string; // Optional for SMS, required for Email
  body: string; // Content syntax containing custom variable tokens like {{student_name}}
  variables: string[]; // List of required lookup tokens e.g. ["student_name", "due_date", "balance"]
  createdAt: string; // ISO string timestamps
  updatedAt: string;
}

/**
 * Individual message log entry documenting communications bound by multi-tenant school ID.
 */
export interface MessageRecord {
  id: string; // Message UUID
  schoolId: string; // Multi-tenant link
  templateId?: string; // Opt association with pre-configured templates
  senderId: string; // Actor posting the message
  recipientId: string; // Target individual ID e.g. parent, staff or student UUID
  recipientGroup: RecipientGroup; // Recipient group segmentation filter
  channel: CommunicationChannel;
  subject?: string;
  body: string; // Interpolated content sent
  status: DeliveryStatus;
  scheduledFor?: string; // Timestamp if delayed dispatch was requested
  sentAt?: string; // Final transmission timestamp completed by the queue worker
  errorMessage?: string; // Holds trace diagnostics if delivery status becomes FAILED
  createdAt: string;
}

/**
 * Event-driven historical breakdown of single message delivery attempt ticks (e.g. gateway retries).
 */
export interface DeliveryLog {
  id: string;
  messageId: string; // Link to master MessageRecord
  attemptCount: number; // Current gateway retry sequence index
  status: DeliveryStatus;
  gatewayResponse?: string; // Retained payload responses from SMS/Email vendors (e.g. Twilio, SendGrid)
  executedAt: string;
}

/**
 * Query filter variables passed to retrieve historical grids.
 */
export interface CommunicationFilters {
  channel?: CommunicationChannel;
  group?: RecipientGroup;
  status?: DeliveryStatus;
  templateId?: string;
}
