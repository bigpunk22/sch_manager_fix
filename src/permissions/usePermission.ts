/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { usePlatform } from '../store';
import { Permission } from './permissions';
import { roleService } from '../services/roleService';
import { useState, useEffect } from 'react';

/**
 * Hook to retrieve if the active user session holds the requested permission node.
 * Uses zero static role checks within components to keep views highly decoupled.
 * Resolves permissions dynamically from tenant-scoped custom roles database.
 * 
 * @param permission Direct string permission node (e.g., 'finance.approve')
 * @returns boolean representing if access is granted.
 */
export function usePermission(permission: Permission | string): boolean {
  const { currentUser } = usePlatform();

  if (!currentUser) return false;

  return currentUser.permissions.includes(permission as string) || currentUser.permissions.includes('*');
}
