/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { usePlatform } from '../../../store';
import { AuditApiService } from '../api/auditService';
import { AuditAction } from '../types';

/**
 * Custom React Hook exposing single-invocation audit trail logging.
 * Automatically extracts actor credentials (currentUser) and tenant metrics (activeTenant).
 */
export function useAuditLogger() {
  const { currentUser, activeTenant } = usePlatform();

  const logEvent = async (params: {
    action: AuditAction | string;
    entityName: string;
    entityId: string;
    oldValue?: any;
    newValue?: any;
  }) => {
    // Audit logs require context boundaries, fallback to standard sandbox accounts if not signed in
    const activeUserId = currentUser?.id || 'system-fallback-actor';
    const activeSchoolId = activeTenant?.id || currentUser?.tenantId || 't-greenwood';

    try {
      const record = await AuditApiService.logAction({
        schoolId: activeSchoolId,
        userId: activeUserId,
        action: params.action,
        entityName: params.entityName,
        entityId: params.entityId,
        oldValue: params.oldValue,
        newValue: params.newValue,
      });

      console.log(`[COMPLIANCE SECURE TRACE] Event successfully logged: "${params.action}" with metadata:`, record);
      return record;
    } catch (err) {
      console.error('[COMPLIANCE TRACE FATAL] Failed securely executing double-dispatch log update:', err);
      return null;
    }
  };

  return { logEvent };
}
