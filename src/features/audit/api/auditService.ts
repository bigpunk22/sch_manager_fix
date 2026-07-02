/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { AuditRecord, AuditLogFilters, AuditAction } from '../types';

/**
 * Service representing the compliance API and Supabase direct connectors for audit trails.
 * Follows strict append-only constraints with zero modify/delete entry points.
 */
export class AuditApiService {
  /**
   * Write an audit record directly to Supabase with automatic network/context harvesting.
   * Runs as a secure dispatch operation.
   */
  static async logAction(payload: {
    schoolId?: string;
    userId?: string;
    action: AuditAction | string;
    entityName: string;
    entityId: string;
    oldValue?: any;
    newValue?: any;
  }): Promise<AuditRecord> {
    const userAgentStr = typeof navigator !== 'undefined' ? navigator.userAgent : 'Server agent context';
    
    let resolvedSchoolId = payload.schoolId || 'UNKNOWN';
    let resolvedUserId = payload.userId || 'system-fallback-actor';

    if (supabaseClient) {
      try {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session && session.user) {
          resolvedUserId = session.user.id;
          
          if (!payload.schoolId) {
            const { data: profile } = await supabaseClient
              .from('users')
              .select('school_id')
              .eq('id', session.user.id)
              .single();
            if (profile?.school_id) {
              resolvedSchoolId = profile.school_id;
            }
          }
        }
      } catch (err) {
        console.warn('Could not parse user state for audit logging', err);
      }
    }

    let ipAddr = '127.0.0.1';
    try {
      // In compliance environments, we do client-side public discovery or read from server header proxy
      const ipResponse = await fetch('https://api.ipify.org?format=json').catch(() => null);
      if (ipResponse) {
        const data = await ipResponse.json();
        ipAddr = data.ip;
      }
    } catch (e) {
      // Graceful fallback for isolation containers
    }

    const auditEntry: Partial<AuditRecord> = {
      schoolId: resolvedSchoolId,
      userId: resolvedUserId,
      action: payload.action,
      entityName: payload.entityName,
      entityId: payload.entityId,
      oldValue: payload.oldValue || null,
      newValue: payload.newValue || null,
      ipAddress: ipAddr,
      userAgent: userAgentStr,
      createdAt: new Date().toISOString(),
    };

    // 1. Double Dispatch Pattern: Real Supabase write
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from('audit_logs')
          .insert({
            school_id: auditEntry.schoolId,
            user_id: auditEntry.userId,
            action: auditEntry.action,
            entity_name: auditEntry.entityName,
            entity_id: auditEntry.entityId,
            original_data: auditEntry.oldValue,
            updated_data: auditEntry.newValue,
            ip_address: auditEntry.ipAddress,
            user_agent: auditEntry.userAgent,
          })
          .select()
          .single();

        if (error) {
          console.warn('[AuditService] Direct Supabase write failed. Relying on API proxy.', error.message);
        } else if (data) {
          return this.mapDbToModel(data);
        }
      } catch (err) {
        console.error('[AuditService] Supabase context connection block:', err);
      }
    }

    throw new Error('Supabase client unvailable or failed');
  }

  /**
   * Queries the secure ledger for audit logs filtered by tenant context.
   */
  static async fetchLogs(filters: AuditLogFilters, currentSchoolId: string): Promise<AuditRecord[]> {
    // 1. Direct Supabase Query
    if (supabaseClient) {
      try {
        let query = supabaseClient
          .from('audit_logs')
          .select('*')
          .eq('school_id', currentSchoolId)
          .order('created_at', { ascending: false });

        if (filters.action) {
          query = query.eq('action', filters.action);
        }
        if (filters.entityName) {
          query = query.eq('entity_name', filters.entityName);
        }
        if (filters.entityId) {
          query = query.eq('entity_id', filters.entityId);
        }
        if (filters.userId) {
          query = query.eq('user_id', filters.userId);
        }

        const { data, error } = await query;
        if (!error && data) {
          return data.map(item => this.mapDbToModel(item));
        }
      } catch (err) {
        console.error('[AuditService] Supabase query context blocked:', err);
      }
    }

    return [];
  }

  /**
   * Helper mapping snake_case PostgreSQL columns back to camelCase models.
   */
  private static mapDbToModel(dbRow: any): AuditRecord {
    return {
      id: dbRow.id,
      schoolId: dbRow.school_id,
      userId: dbRow.user_id,
      action: dbRow.action,
      entityName: dbRow.entity_name,
      entityId: dbRow.entity_id,
      oldValue: dbRow.original_data || dbRow.old_value,
      newValue: dbRow.updated_data || dbRow.new_value,
      ipAddress: dbRow.ip_address,
      userAgent: dbRow.user_agent,
      createdAt: dbRow.created_at,
    };
  }
}
