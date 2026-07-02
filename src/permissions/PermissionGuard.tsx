/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { usePermission } from './usePermission';
import { Permission } from './permissions';

interface PermissionGuardProps {
  permission: Permission | string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Access Control Boundary Component.
 * Wraps sensitive actions or content blocks and renders them only if permitted.
 */
export function PermissionGuard({
  permission,
  children,
  fallback = null,
}: PermissionGuardProps) {
  const isAllowed = usePermission(permission);

  if (!isAllowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
