/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Scalable Permission Registry for the EduSaaS School Management System.
 * Mapped to fine-grained visual actions, pages, and route controls.
 */
export const PERMISSIONS = {
  // Dashboard Node
  DASHBOARD_VIEW: 'dashboard.view',

  // School Administration Config Nodes
  SCHOOL_VIEW: 'school.view',
  SCHOOL_EDIT: 'school.edit',

  // Students Directory Nodes
  STUDENTS_VIEW: 'students.view',
  STUDENTS_CREATE: 'students.create',
  STUDENTS_EDIT: 'students.edit',
  STUDENTS_DELETE: 'students.delete',

  // Parents Directory Nodes
  PARENTS_VIEW: 'parents.view',
  PARENTS_CREATE: 'parents.create',

  // Academic Staff/HR Directory Nodes
  STAFF_VIEW: 'staff.view',
  STAFF_CREATE: 'staff.create',

  // Daily Operations / Attendance Nodes
  ATTENDANCE_VIEW: 'attendance.view',
  ATTENDANCE_MARK: 'attendance.mark',

  // Pupil Scores / Assignments Nodes
  SCORES_VIEW: 'scores.view',
  SCORES_CREATE: 'scores.create',

  // Exam Results/Publishing Nodes
  RESULTS_VIEW: 'results.view',
  RESULTS_PUBLISH: 'results.publish',

  // Corporate Finance/Bursary Nodes
  FINANCE_VIEW: 'finance.view',
  FINANCE_CREATE: 'finance.create',
  FINANCE_APPROVE: 'finance.approve',

  // Transport Fleet and Logistics Log nodes
  TRANSPORT_VIEW: 'transport.view',
  TRANSPORT_MANAGE: 'transport.manage',

  // Messaging / Mass Alerts SMTP and APIs Nodes
  COMMUNICATION_VIEW: 'communication.view',
  COMMUNICATION_SEND: 'communication.send',

  // Analytical Systems Dynamic Reporting Nodes
  REPORTS_VIEW: 'reports.view'
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];
