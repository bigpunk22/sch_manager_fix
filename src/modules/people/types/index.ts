/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type StudentStatus = 'active' | 'suspended' | 'promo_pending' | 'deactivated';

/**
 * Interface representing a student record in the educational ledger.
 * Linked to a Class and Academic Year context. No orphans allowed.
 */
export interface Student {
  id: string;
  name: string;
  admissionNumber: string;
  gender: 'male' | 'female' | 'other';
  dob: string; // YYYY-MM-DD
  classId: string; // Reference to Class
  academicYearId: string; // Reference to AcademicYear
  status: StudentStatus;
  createdAt: string;
  deleted_at?: string;
}

/**
 * Interface representing a parent or legal guardian.
 * Houses links to multiple student records.
 */
export interface Parent {
  id: string;
  name: string;
  email: string;
  phone: string;
  studentIds: string[]; // Linked students (Cannot be orphan)
  deleted_at?: string;
}

export type StaffRole = 'teacher' | 'bursar' | 'clerk' | 'admin_secretary' | 'school_admin';

/**
 * Interface representing a school employee / academic node.
 */
export interface Staff {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  payrollStatus: 'active' | 'leave' | 'terminated';
  deleted_at?: string;
}

/**
 * Interface representing a classroom context.
 * Combination of Class, Arm, and Academic Year context.
 */
export interface ClassItem {
  id: string;
  className: string; // e.g. "JSS1", "SS2"
  arm: string; // e.g. "Gold", "Blue", "A"
  name: string; // Combined: `${className} ${arm}`
  academicYearId: string;
  mainTeacherId: string; // Lead classroom teacher (Staff reference)
}

/**
 * Teacher assignment map.
 * Connects Teachers to a subject in a specific Class during an Academic Year context.
 */
export interface TeacherAssignment {
  id: string;
  staffId: string; // Reference to Staff (of role 'teacher')
  subject: string; // e.g. "Mathematics", "Chemistry"
  classId: string; // Reference to ClassItem
  academicYearId: string; // Reference to AcademicYear
}

export interface SubjectItem {
  id: string;
  name: string;
}

/**
 * Full state representing local database layer for People Management.
 * Serialized in localStorage.
 */
export interface PeopleModuleState {
  students: Student[];
  parents: Parent[];
  staff: Staff[];
  classes: ClassItem[];
  assignments: TeacherAssignment[];
  subjects: SubjectItem[];
}
