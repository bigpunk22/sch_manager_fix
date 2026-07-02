/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping a database-managed RBAC role.
 */
export interface AppRole {
  id: string; // primary UUID
  schoolId: string; // Tenant link
  code: string; // e.g. "TEACHER_DEPT_HEAD"
  name: string; // e.g. "Department Head"
  description?: string;
  isSystem: boolean; // System roles cannot be custom deleted
  createdAt: string;
}

/**
 * Atomic user-to-role relation assignment payload.
 */
export interface UserRoleAssignment {
  userId: string;
  roleId: string;
}
