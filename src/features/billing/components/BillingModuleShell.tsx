/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolBilling } from '../hooks/useBilling';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell for managing SaaS pricing limits and active subscriptions.
 */
export function BillingModuleShell({ schoolId }: Props): React.ReactElement {
  const { plan, isLoading, isError, error, changeTier, isChangingTier } = useSchoolBilling(schoolId);

  if (isLoading) {
    return <div id="billing_loading_shell">Verifying subscription clearance with Melora billing system...</div>;
  }

  if (isError) {
    return (
      <div id="billing_error_shell" className="text-red-600">
        Fatal: Failed to verify status limits. Trace: {error?.message}
      </div>
    );
  }

  const handleUpgrade = async (tier: 'BASIC' | 'GROWTH' | 'ENTERPRISE') => {
    await changeTier(tier);
  };

  return (
    <div id="billing_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Melora Subscription Control Desk</h3>
        <p className="text-xs text-slate-500 font-mono font-bold">Tenant Tier: {plan?.tier} - Status: {plan?.status}</p>
      </div>

      <div className="pt-2 text-xs font-mono space-y-1">
        <p>Tenant ID Routing: {schoolId}</p>
        <p>Billing Cycle Expiration: {plan?.periodEndsAt ? new Date(plan.periodEndsAt).toLocaleDateString() : 'N/A'}</p>
      </div>

      <div className="pt-4 border-t flex gap-2">
        <button
          type="button"
          disabled={isChangingTier || plan?.tier === 'BASIC'}
          onClick={() => handleUpgrade('BASIC')}
          className="bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-xs px-2.5 py-1 rounded"
        >
          Select Basic
        </button>
        <button
          type="button"
          disabled={isChangingTier || plan?.tier === 'GROWTH'}
          onClick={() => handleUpgrade('GROWTH')}
          className="bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-xs px-2.5 py-1 rounded"
        >
          Upgrade Growth
        </button>
        <button
          type="button"
          disabled={isChangingTier || plan?.tier === 'ENTERPRISE'}
          onClick={() => handleUpgrade('ENTERPRISE')}
          className="bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-xs px-2.5 py-1 rounded"
        >
          Upgrade Enterprise
        </button>
      </div>
    </div>
  );
}
