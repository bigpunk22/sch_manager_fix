/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping a user profile from the database context.
 */
export interface DbUser {
  id: string; // user UUID
  schoolId: string; // Tenant context link
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'INVITED';
  createdAt: string;
}
