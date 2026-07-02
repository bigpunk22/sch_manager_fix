/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery } from '@tanstack/react-query';
import { ReportApiService } from '../api/reportService';
import { SystemReportMetrics } from '../types';

/**
 * Hook loading real-time analytic profiles.
 */
export function useSchoolReporting(schoolId: string) {
  return useQuery<SystemReportMetrics, Error>({
    queryKey: ['reports', 'metrics', schoolId],
    queryFn: () => ReportApiService.calculateMetrics(schoolId),
    enabled: !!schoolId,
  });
}
