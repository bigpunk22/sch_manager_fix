/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { SystemReportMetrics } from '../types';

/**
 * Service orchestrating analytical report calculations across tenant workspaces.
 */
export class ReportApiService {
  /**
   * Run real-time aggregate operations across tables using Supabase RPC functions.
   */
  static async calculateMetrics(schoolId: string): Promise<SystemReportMetrics> {
    if (supabaseClient) {
      // Execute PostgreSQL stored reporting function via direct RPC hook
      const { data, error } = await supabaseClient.rpc('calculate_school_compliance_metrics', {
        target_school_id: schoolId,
      });

      if (!error && data) {
        return {
          totalStudentsRecorded: data.total_students,
          totalRevenueRecieved: data.total_revenue,
          outstandingDebts: data.outstanding_debts,
          averageGradeScore: data.average_grade,
        };
      }
    }

    // Fallback to HTTP API query path
    const response = await apiInstance.get<SystemReportMetrics>(`/schools/${schoolId}/reports/dashboard-metrics`);
    return response.data;
  }
}
