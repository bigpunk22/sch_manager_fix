/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface mapping school subscription structures.
 */
export interface SaaSBillingPlan {
  schoolId: string;
  tier: 'BASIC' | 'GROWTH' | 'ENTERPRISE';
  status: 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED';
  periodEndsAt: string;
  trialEndsAt?: string;
}
