/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface representing a student daily attendance status record.
 * Attendance is tracked per enrollment, per classroom context, on a distinct date.
 */
export interface StudentAttendance {
  id: string; // Composite key: `${date}_${classId}_${studentId}`
  studentId: string;
  classId: string;
  date: string; // Formatting standard: YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks?: string; // Optional reasoning or feedback logs
}

/**
 * Interface representing a student's numerical raw percentage score within an assessment component.
 * Maps to a distinct subject topic inside a classroom arm during an Academic Year context.
 */
export interface StudentScore {
  id: string; // Composite key: `${studentId}_${classId}_${subject}_${assessmentComponentId}`
  studentId: string;
  classId: string;
  subject: string;
  academicYearId: string;
  assessmentComponentId: string; // e.g. "as-homework"
  score: number; // Raw integer score value (must be verified between 0 and 100)
}

/**
 * Status values describing the sequential lifecycle state of Class Subject exam compilations.
 * State flow strictly enforces: Draft -> Submitted -> Approved -> Published -> Locked.
 */
export type ResultStatus = 'draft' | 'submitted' | 'approved' | 'published' | 'locked';

/**
 * Interface representing the administrative regulatory state of results.
 * Governs active spreadsheet editing locks and approval validations.
 */
export interface ClassSubjectStatus {
  id: string; // Composite key: `${classId}_${subject}`
  classId: string;
  subject: string;
  academicYearId: string;
  status: ResultStatus;
  submittedBy?: string; // Teacher user reference
  submittedAt?: string; // Date ISO string
  approvedBy?: string; // Administrator/School Administrator user reference
  approvedAt?: string; // Date ISO string
  rejectionReason?: string; // Comment logged when status is rejected back to Draft
}

/**
 * Structured academic evaluation summary calculated dynamically for a student.
 */
export interface StudentSubjectSummary {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  scores: Record<string, number>; // Maps: componentId -> numeric percentage score
  totalWeightedScore: number; // Aggregated score computed using setup component weights
  grade: string; // Matched letter grade (e.g. "A", "B", "C")
  gpaPoint: number; // Matched GPA weight (e.g. 4.0, 3.0)
}

/**
 * Combined high-level analytical compilation of classroom parameters for a subject unit.
 */
export interface ClassResultsSummary {
  classId: string;
  className: string;
  subject: string;
  academicYearId: string;
  status: ResultStatus;
  students: StudentSubjectSummary[];
  averagePercentage: number;
  passCount: number;
  rejectionReason?: string;
}

/**
 * Root serialized database structure for academics state persistence under localStorage.
 */
export interface AcademicsState {
  attendance: StudentAttendance[];
  scores: StudentScore[];
  resultStatuses: ClassSubjectStatus[];
}
