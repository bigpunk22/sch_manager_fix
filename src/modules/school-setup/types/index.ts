/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SchoolType = 'primary' | 'secondary' | 'k12' | 'higher_end' | 'technical';

export interface SchoolIdentity {
  name: string;
  logoUrl?: string;
  country: string;
  currency: string;
  timezone: string;
  schoolType: SchoolType;
}

export type AcademicYearStatus = 'active' | 'archived' | 'planned';

export interface AcademicYear {
  id: string;
  name: string; // e.g. "2025-2026"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: AcademicYearStatus;
}

export interface AcademicPeriod {
  id: string;
  academicYearId: string;
  name: string; // e.g. "Term 1"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  sortOrder: number;
}

export interface AssessmentComponent {
  id: string;
  academicYearId: string;
  name: string; // e.g. "Assignments"
  weight: number; // e.g. 30 (representing 30%)
}

export type GradingMode = 'percentage' | 'gpa';

export interface GradeThreshold {
  id: string;
  grade: string; // e.g. "A", "B", "C"
  minPercent: number; // e.g. 90
  maxPercent: number; // e.g. 100
  gpaPoint?: number; // e.g. 4.0
}

export interface GradingSystem {
  academicYearId: string;
  mode: GradingMode;
  thresholds: GradeThreshold[];
}

export interface SchoolSetupState {
  identity: SchoolIdentity;
  academicYears: AcademicYear[];
  periods: AcademicPeriod[];
  assessments: AssessmentComponent[];
  gradings: GradingSystem[];
}
