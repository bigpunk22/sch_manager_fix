/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { usePlatform } from '../store';
import { Tenant } from '../types';

/**
 * Custom hook returning tenant specific status, features availability based on tiers.
 */
export function useTenant() {
  const { activeTenant, tenants, setActiveTenant } = usePlatform();

  const isBasic = activeTenant?.tier === 'basic';
  const isPro = activeTenant?.tier === 'pro';
  const isEnterprise = activeTenant?.tier === 'enterprise';

  /**
   * Evaluates custom capabilities based on subscription tier.
   */
  const supportsSmsGateway = !!(isPro || isEnterprise);
  const supportsAdvancedReports = !!isEnterprise;
  const supportsUnlimitedBranches = !!isEnterprise;

  const currentSubdomainUrl = activeTenant ? `https://${activeTenant.subdomain}.saas-school.edu` : '';

  return {
    tenant: activeTenant,
    allTenants: tenants,
    setSchoolTenant: (tenant: Tenant) => setActiveTenant(tenant),
    isBasic,
    isPro,
    isEnterprise,
    supportsSmsGateway,
    supportsAdvancedReports,
    supportsUnlimitedBranches,
    currentSubdomainUrl,
  };
}
