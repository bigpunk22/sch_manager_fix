/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ServiceEventName, ServiceEventPayload, AuditLog, School, Invoice, Payment } from './types';

/**
 * Interface representing external notifications (SMTP, webhook, SMS, push alerts).
 */
export interface OutboundNotification {
  id: string;
  recipientId: string;
  schoolId: string;
  type: 'EMAIL' | 'SMS' | 'IN_APP';
  subject: string;
  body: string;
  sentAt: string;
}

/**
 * Event-Driven System Dispatcher.
 * Coordinates database operations, audit trails, and outbound messaging pipelines
 * without synchronous bottlenecks.
 */
export class EventRouter {
  private static handlers: Record<ServiceEventName, ((payload: ServiceEventPayload) => Promise<void>)[]> = {
    SCHOOL_CREATED: [],
    INVOICE_GENERATED: [],
    PAYMENT_CONFIRMED: [],
    GRACE_STARTED: [],
    SCHOOL_SUSPENDED: [],
    RESULT_PUBLISHED: []
  };

  /**
   * Registers a specific event processor.
   */
  static subscribe(event: ServiceEventName, handler: (payload: ServiceEventPayload) => Promise<void>): void {
    if (!this.handlers[event]) {
      this.handlers[event] = [];
    }
    this.handlers[event].push(handler);
  }

  /**
   * Dispatches events asynchronously to all registered queues.
   * Auto-records Audit logs and runs corresponding state updates.
   */
  static async publish(payload: ServiceEventPayload): Promise<{ auditLog: AuditLog; notificationsCreated: OutboundNotification[] }> {
    console.log(`[EVENT DISPATCHER] Publishing event ${payload.eventName} for tenant ${payload.schoolId}`);

    // Part A: Auto-generate the audit log standard record
    const auditLog: AuditLog = {
      id: `audit-${payload.id}`,
      schoolId: payload.schoolId,
      actorType: payload.actorType,
      actorId: payload.actorId,
      action: payload.eventName,
      targetType: payload.targetType,
      targetId: payload.targetId,
      details: payload.details,
      metadata: payload.metadata,
      timestamp: payload.timestamp
    };

    // Simulated db write: await db.audit_logs.create({ data: auditLog });
    console.log(`[AUDIT INSERTER] Securely logged: "${auditLog.details}" under key ${auditLog.id}`);

    // Part B: Distribute event to custom background subscribers
    const eventHandlers = this.handlers[payload.eventName] || [];
    const executionPromises = eventHandlers.map(handler => 
      handler(payload).catch(err => {
        console.error(`[EVENT FLOW ERROR] Subscriber on ${payload.eventName} failed:`, err);
      })
    );
    
    // Non-blocking trigger of subscribers
    Promise.all(executionPromises);

    // Part C: Trigger optional Notifications workflows based on the event context
    const notificationsCreated = this.compileNotificationsForEvent(payload);

    return {
      auditLog,
      notificationsCreated
    };
  }

  /**
   * Factory compilation of notifications. Keeps domain templates fully structured.
   */
  private static compileNotificationsForEvent(payload: ServiceEventPayload): OutboundNotification[] {
    const notifications: OutboundNotification[] = [];
    const timestamp = new Date().toISOString();

    switch (payload.eventName) {
      case 'SCHOOL_CREATED':
        notifications.push({
          id: `notif-${payload.id}-1`,
          recipientId: 'super-admin-group',
          schoolId: payload.schoolId,
          type: 'EMAIL',
          subject: 'New SaaS Tenant Provisioned',
          body: `School namespace for "${payload.details}" has been successfully configured in the Postgres catalog.`,
          sentAt: timestamp
        });
        break;

      case 'INVOICE_GENERATED':
        notifications.push({
          id: `notif-${payload.id}-2`,
          recipientId: 'school-billing-officer',
          schoolId: payload.schoolId,
          type: 'EMAIL',
          subject: 'Academic Subscription Invoice Ready',
          body: `A new term statement has been formulated for school ${payload.schoolId}. Please review bank wire routing information.`,
          sentAt: timestamp
        });
        break;

      case 'PAYMENT_CONFIRMED':
        notifications.push({
          id: `notif-${payload.id}-3`,
          recipientId: 'school-billing-officer',
          schoolId: payload.schoolId,
          type: 'IN_APP',
          subject: 'Payment Settled Successfully',
          body: `Your payment verification completed successfully. Status reverted to ACTIVE. Thanks for school fee ledger compliance.`,
          sentAt: timestamp
        });
        break;

      case 'GRACE_STARTED':
        notifications.push({
          id: `notif-${payload.id}-4`,
          recipientId: 'school-superintendent',
          schoolId: payload.schoolId,
          type: 'SMS',
          subject: 'URGENT: Trial Grace Bound Alert',
          body: `Critical notice: Payment collection has passed deadline. A 7-day school freeze countdown has commenced.`,
          sentAt: timestamp
        });
        break;

      case 'SCHOOL_SUSPENDED':
        notifications.push({
          id: `notif-${payload.id}-5`,
          recipientId: 'school-staff-notif',
          schoolId: payload.schoolId,
          type: 'EMAIL',
          subject: 'Tenant Access Restated to SUSPENDED',
          body: `School database access is temporarily locked due to unpaid invoicing balances. Direct administrative inquiries to support.`,
          sentAt: timestamp
        });
        break;

      case 'RESULT_PUBLISHED':
        notifications.push({
          id: `notif-${payload.id}-6`,
          recipientId: 'parent-student-cohort',
          schoolId: payload.schoolId,
          type: 'IN_APP',
          subject: 'Grades & Assessment Metrics Released',
          body: `Term evaluation card is now active. Log in to the isolated portal dashboard to download secure PDF cards.`,
          sentAt: timestamp
        });
        break;
    }

    return notifications;
  }
}

/**
 * Standard background initialization of critical event routing triggers.
 */
export function registerCoreSaaSEventSubscribers(): void {
  
  // Subscriber 1: Log analytical performance summaries on PAYMENT_CONFIRMED
  EventRouter.subscribe('PAYMENT_CONFIRMED', async (payload) => {
    // Perform high-scale background aggregate calculations
    console.log(`[ANALYTICS ENGINE] Incremented global metrics on verified billing reference ${payload.targetId}`);
  });

  // Subscriber 2: Sync external CRM registries when a school is created
  EventRouter.subscribe('SCHOOL_CREATED', async (payload) => {
    console.log(`[CRM CONNECTOR] Synchronizing Salesforce workspace for new tenant "${payload.targetId}"`);
  });

  // Subscriber 3: Clean application caches during school suspension blocks
  EventRouter.subscribe('SCHOOL_SUSPENDED', async (payload) => {
    console.log(`[REDIS FLUSHER] Purged session tokens for users connected to suspended school: ${payload.schoolId}`);
  });
}
