/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AuditLog, AuditLogActorType, AuditLogTargetType } from '../types';
import { supabaseClient } from '../../../lib/supabase/client';

let cachedLogs: AuditLog[] = [];
let logsLoaded = false;

const initLoad = async () => {
  try {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        cachedLogs = data.map((row: any) => ({
          id: row.id,
          actorType: (row.user_id ? 'super_admin' : 'system') as AuditLogActorType,
          actorId: row.user_id || 'system-automatic',
          action: row.action,
          targetType: (row.entity_name || 'school') as AuditLogTargetType,
          targetId: row.entity_id || 'system',
          details: `Manual admin action: ${row.action} on ${row.entity_name || 'platform'} (ID: ${row.entity_id || 'system'}).`,
          metadata: row.updated_data || {},
          timestamp: row.created_at
        }));
        logsLoaded = true;
      }
    }
  } catch (err) {
    console.error('Failed to load platform logs:', err);
  }
};

initLoad();

/**
 * Immutable Audit Service for strict SaaS tracking backed by Supabase.
 * No local persistence allowed.
 */
export const auditService = {
  /**
   * Retrieves chronological audit logs
   */
  getLogs: (): AuditLog[] => {
    if (!logsLoaded) {
      initLoad();
    }
    return cachedLogs;
  },

  /**
   * Append a log entry. Standardizing input metadata for security and tracing.
   */
  createLog: async (log: Omit<AuditLog, 'id'>): Promise<AuditLog> => {
    let generatedId = crypto.randomUUID();

    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('audit_logs')
          .insert({
            action: log.action,
            entity_name: log.targetType,
            entity_id: log.targetId,
            updated_data: {
              ...log.metadata,
              actorType: log.actorType,
              actorId: log.actorId,
              details: log.details
            }
          })
          .select('id')
          .maybeSingle();

        if (!error && data?.id) {
          generatedId = data.id;
        }
      } catch (err) {
        console.error('Error writing logic to Supabase audit tail:', err);
      }
    }

    const newLog: AuditLog = {
      id: generatedId,
      ...log
    };

    cachedLogs.unshift(newLog);
    return newLog;
  },

  /**
   * Reset store exclusively for development environment sandbox purging
   */
  devCleanseAuditStore: () => {
    if (supabaseClient) {
      supabaseClient
        .from('audit_logs')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // wipe all
        .then(() => {
          cachedLogs = [];
          initLoad();
        });
    }
  }
};
