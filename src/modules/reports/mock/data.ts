/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ReportState } from '../types';

export const mockReportDb: ReportState = {
  dashboardKPIs: [
    { id: 'kpi-1', schoolId: 't-greenwood', label: 'Total Students', value: 850, trend: 5.2, format: 'number' },
    { id: 'kpi-2', schoolId: 't-greenwood', label: 'Revenue (Term 1)', value: 125000, trend: 12.5, format: 'currency' },
    { id: 'kpi-3', schoolId: 't-greenwood', label: 'Average Attendance', value: 94.5, trend: 1.1, format: 'percentage' },
    { id: 'kpi-4', schoolId: 't-greenwood', label: 'Academic Pass Rate', value: 88.2, trend: -0.5, format: 'percentage' },
  ],
  academicTrends: [
    { termId: 't1', schoolId: 't-greenwood', termName: 'Term 1 2024', averageScore: 72.5, passRate: 85 },
    { termId: 't2', schoolId: 't-greenwood', termName: 'Term 2 2024', averageScore: 75.1, passRate: 88 },
    { termId: 't3', schoolId: 't-greenwood', termName: 'Term 3 2024', averageScore: 78.4, passRate: 91 },
    { termId: 't1-25', schoolId: 't-greenwood', termName: 'Term 1 2025', averageScore: 71.2, passRate: 84 },
  ],
  financeTrends: [
    { month: 'Sep', schoolId: 't-greenwood', revenue: 45000, expenses: 12000 },
    { month: 'Oct', schoolId: 't-greenwood', revenue: 15000, expenses: 14000 },
    { month: 'Nov', schoolId: 't-greenwood', revenue: 8000, expenses: 13500 },
    { month: 'Dec', schoolId: 't-greenwood', revenue: 5000, expenses: 18000 },
    { month: 'Jan', schoolId: 't-greenwood', revenue: 65000, expenses: 15000 },
  ],
  attendanceStats: [
    { classLevel: 'Grade 1', schoolId: 't-greenwood', presentRate: 95.5, absentRate: 4.5 },
    { classLevel: 'Grade 2', schoolId: 't-greenwood', presentRate: 96.0, absentRate: 4.0 },
    { classLevel: 'Grade 3', schoolId: 't-greenwood', presentRate: 92.5, absentRate: 7.5 },
    { classLevel: 'Grade 4', schoolId: 't-greenwood', presentRate: 94.1, absentRate: 5.9 },
    { classLevel: 'Grade 5', schoolId: 't-greenwood', presentRate: 91.8, absentRate: 8.2 },
  ]
};
