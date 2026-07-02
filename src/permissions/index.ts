/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export * from './permissions';
export * from './rolePermissions';
export * from './usePermission';
export * from './PermissionGuard';
export * from './ProtectedRoute';

import { User } from '../types';
import { roleService } from '../services/roleService';

/**
 * Backward compatibility helper for legacy code checks.
 * Determines if a user (or current session identity) contains a specified permission node.
 */
export function hasPermission(user: User | null, permission: string): boolean {
  if (!user) return false;
  return user.permissions.includes(permission) || user.permissions.includes('*');
}

/**
 * Backward compatibility helper for legacy role checks.
 */
export function hasRole(user: User | null, allowedRoles: string[]): boolean {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}
