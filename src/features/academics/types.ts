/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping Course / Subject entries.
 */
export interface Course {
  id: string;
  schoolId: string;
  code: string; // e.g. "MAT-101"
  name: string; // e.g. "Introductory Calculus"
  description?: string;
  academicYearId: string;
}

/**
 * Interface mapping Student academic evaluation scores.
 */
export interface EvaluationScore {
  id: string;
  schoolId: string;
  studentId: string;
  courseId: string;
  score: number; // raw value achieved
  maxScore: number; // e.g. 100
  assessmentType: 'CA_EXAM' | 'FINAL_EXAM' | 'HOMEWORK' | 'PROJECT';
}
