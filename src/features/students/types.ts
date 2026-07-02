/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping Student core properties directly backed by database column schema.
 */
export interface DbStudent {
  id: string; // school primary Student UUID
  schoolId: string; // Dynamic school mapping
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  admissionNo: string;
  rollNo?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'GRADUATED';
}
