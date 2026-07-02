/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface KPI {
  id: string;
  schoolId: string;
  label: string;
  value: string | number;
  trend: number; // positive or negative percentage
  format: 'currency' | 'number' | 'percentage';
}

export interface ChartDataPoint {
  schoolId: string;
  name: string;
  value: number;
  secondaryValue?: number;
}

export interface AcademicTermReport {
  termId: string;
  schoolId: string;
  termName: string;
  averageScore: number;
  passRate: number;
}

export interface FinanceData {
  schoolId: string;
  month: string;
  revenue: number;
  expenses: number;
}

export interface AttendanceData {
  schoolId: string;
  classLevel: string;
  presentRate: number;
  absentRate: number;
}

export interface ReportState {
  dashboardKPIs: KPI[];
  academicTrends: AcademicTermReport[];
  financeTrends: FinanceData[];
  attendanceStats: AttendanceData[];
}
