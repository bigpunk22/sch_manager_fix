/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery } from '@tanstack/react-query';
import { AuditApiService } from '../api/auditService';
import { AuditLogFilters, AuditRecord } from '../types';
import { usePlatform } from '../../../store';

/**
 * Access hook for reading immutable compliance audit logs within a school tenant context.
 */
export function useAuditLogs(filters: AuditLogFilters = {}) {
  const { activeTenant } = usePlatform();
  const currentSchoolId = activeTenant?.id || '';

  return useQuery<AuditRecord[], Error>({
    queryKey: ['compliance', 'auditLogs', currentSchoolId, filters],
    queryFn: async () => {
      if (!currentSchoolId) return [];
      return AuditApiService.fetchLogs(filters, currentSchoolId);
    },
    enabled: !!currentSchoolId,
    refetchInterval: 10000, // Sync loop every 10 seconds for real-time compliance ledger updating
  });
}
