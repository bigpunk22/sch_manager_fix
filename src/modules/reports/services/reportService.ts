/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation } from '@tanstack/react-query';
import { mockReportDb } from '../mock/data';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const reportService = {
  useDashboardKPIs: () => useQuery({
    queryKey: ['report_kpis'],
    queryFn: async () => {
      await delay(400);
      return mockReportDb.dashboardKPIs;
    }
  }),

  useAcademicTrends: () => useQuery({
    queryKey: ['report_academic_trends'],
    queryFn: async () => {
      await delay(500);
      return mockReportDb.academicTrends;
    }
  }),

  useFinanceTrends: () => useQuery({
    queryKey: ['report_finance_trends'],
    queryFn: async () => {
      await delay(450);
      return mockReportDb.financeTrends;
    }
  }),

  useAttendanceStats: () => useQuery({
    queryKey: ['report_attendance_stats'],
    queryFn: async () => {
      await delay(400);
      return mockReportDb.attendanceStats;
    }
  }),

  useExportReport: () => useMutation({
    mutationFn: async ({ reportType, format }: { reportType: string, format: string }) => {
      await delay(1200);
      return `mock_export_url_${reportType}_${Date.now()}.${format}`;
    }
  })
};
