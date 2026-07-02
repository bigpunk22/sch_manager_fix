/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuditLogActorType, AuditLogTargetType } from '../types';
import { auditService } from './auditService';
import { AuditApiService } from '../../../features/audit/api/auditService';
import { AuditAction } from '../../../features/audit/types';

export type SaaSPlatformEvent =
  | 'INVOICE_GENERATED'
  | 'SCHOOL_SUSPENDED'
  | 'PAYMENT_CONFIRMED'
  | 'GRACE_STARTED'
  | 'SCHOOL_REACTIVATED'
  | 'SUPER_ADMIN_OVERRIDE'
  | 'PAYMENT_INSTRUCTION_UPDATED'
  | 'INVOICE_SENT'
  | 'GRACE_EXPIRED'
  | 'TENANT_CREATED'
  | 'TENANT_EDITED';

export interface SaaSPlatformEventPayload {
  id: string;
  eventName: SaaSPlatformEvent;
  actorType: AuditLogActorType;
  actorId: string;
  targetType: AuditLogTargetType;
  targetId: string;
  details: string;
  metadata?: Record<string, any>;
  timestamp: string;
}

/**
 * Event-Driven System Service Core
 * Implements centralized event dispatching, business logic triggers,
 * automatic immutable logging, and simulation of asynchronous notification mechanisms.
 */
export const eventService = {
  /**
   * Fetch all triggered platform events dynamically from the database-backed auditService
   */
  getEventsFeed: (): SaaSPlatformEventPayload[] => {
    const logs = auditService.getLogs();
    
    // Fallback seed inside memory if no logs are present yet
    if (logs.length === 0) {
      return [
        {
          id: 'evt-bootstrap-1',
          eventName: 'TENANT_CREATED',
          actorType: 'system',
          actorId: 'system-bootstrap',
          targetType: 'school',
          targetId: 't-greenwood',
          details: 'Tenant Greenwood International registered on the multitenant cluster.',
          timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
          metadata: { studentCount: 1248 }
        }
      ];
    }

    return logs.map((log: any) => ({
      id: `evt-${log.id}`,
      eventName: log.action as SaaSPlatformEvent,
      actorType: log.actorType,
      actorId: log.actorId,
      targetType: log.targetType,
      targetId: log.targetId,
      details: log.details || `Operation ${log.action} executed.`,
      metadata: log.metadata,
      timestamp: log.timestamp || new Date().toISOString()
    }));
  },

  /**
   * Dispatch a new event to the entire SaaS platform ecosystem.
   * This handles business execution, audit trace tracking, and notifications.
   */
  dispatchEvent: async (
    eventName: SaaSPlatformEvent,
    params: {
      actorType: AuditLogActorType;
      actorId: string;
      targetType: AuditLogTargetType;
      targetId: string;
      details: string;
      metadata?: Record<string, any>;
    }
  ): Promise<SaaSPlatformEventPayload> => {
    const timestamp = new Date().toISOString();
    const newEvent: SaaSPlatformEventPayload = {
      id: crypto.randomUUID(),
      eventName,
      actorType: params.actorType,
      actorId: params.actorId,
      targetType: params.targetType,
      targetId: params.targetId,
      details: params.details,
      metadata: params.metadata,
      timestamp,
    };

    // 1. Record event by generating the immutable DB Audit Log tracking entry
    await auditService.createLog({
      actorType: params.actorType,
      actorId: params.actorId,
      action: eventName,
      targetType: params.targetType,
      targetId: params.targetId,
      metadata: params.metadata,
      details: params.details,
      timestamp,
    });

    // 2. Mirror to central compliance-centric AuditApiService for relevant events
    if (eventName === 'SCHOOL_SUSPENDED') {
      AuditApiService.logAction({
        schoolId: params.targetId,
        userId: params.actorId,
        action: AuditAction.SCHOOL_SUSPENDED,
        entityName: 'schools',
        entityId: params.targetId,
        newValue: { eventName, details: params.details, ...params.metadata },
      });
    } else if (['SCHOOL_REACTIVATED', 'GRACE_STARTED', 'GRACE_EXPIRED', 'PAYMENT_CONFIRMED'].includes(eventName)) {
      AuditApiService.logAction({
        schoolId: params.targetId,
        userId: params.actorId,
        action: AuditAction.BILLING_STATUS_CHANGED,
        entityName: 'subscriptions',
        entityId: params.targetId,
        newValue: { eventName, details: params.details, ...params.metadata },
      });
    }

    if (eventName === 'SCHOOL_SUSPENDED' || eventName === 'GRACE_STARTED') {
      console.log(`[Ecosystem Outbound Alert] Sent immediate warning webhook for tenant ${params.targetId}: ${params.details}`);
    }

    return newEvent;
  },

  /**
   * Clear the events feed for storage resets
   */
  clearEventsFeed: () => {
    auditService.devCleanseAuditStore();
  }
};
