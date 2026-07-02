/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { usePlatform } from '../store';
import { Navigate, Outlet } from 'react-router-dom';
import * as Lucide from 'lucide-react';

export default function BillingGuard({ children }: { children?: React.ReactNode }) {
  const { activeTenant, currentUser } = usePlatform();

  // If super_admin, skip billing guard (they manage the SaaS platform)
  if (currentUser.role === 'super_admin') {
    return <>{children || <Outlet />}</>;
  }

  // Active or Grace period -> full access
  if (activeTenant.billingState === 'ACTIVE' || activeTenant.billingState === 'GRACE') {
    return <>{children || <Outlet />}</>;
  }

  // If SUSPENDED or OVERDUE -> restricted
  return (
    <div className="flex h-[calc(100vh-10rem)] items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-red-100 p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Lucide.AlertOctagon className="w-8 h-8 text-red-600" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Account {activeTenant.billingState}</h2>
        <p className="text-slate-600 text-sm mb-6">
          Your school's access to the SMS platform has been restricted due to outstanding billing issues. 
          Please contact our support team or update billing information.
        </p>
        <button disabled className="w-full py-3 bg-red-600 text-white font-bold rounded-lg cursor-not-allowed opacity-70">
          Access Restricted
        </button>
      </div>
    </div>
  );
}
