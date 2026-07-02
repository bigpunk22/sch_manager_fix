/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../../types';

/**
 * Request payload structure for credentials-based authentication.
 */
export interface LoginRequest {
  email: string;
  tenantId: string;
}

/**
 * Authentication response enclosing token data and user roles.
 */
export interface LoginResponse {
  token: string;
  user: User;
}

/**
 * Static configuration metadata that describes a seeded test user account.
 */
export interface SeededUserProfile {
  role: string;
  name: string;
  email: string;
}
