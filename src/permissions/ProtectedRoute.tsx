/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { usePermission } from './usePermission';
import AccessDenied from '../components/AccessDenied';

interface ProtectedRouteProps {
  requiredPermission: string;
  children: React.ReactNode;
}

/**
 * Route protection gatekeeper wrapper.
 * Checks for specific permission nodes before mounting view screens.
 */
export function ProtectedRoute({ requiredPermission, children }: ProtectedRouteProps) {
  const isAllowed = usePermission(requiredPermission);

  if (!isAllowed) {
    return <AccessDenied requiredPermission={requiredPermission} />;
  }

  return <>{children}</>;
}
