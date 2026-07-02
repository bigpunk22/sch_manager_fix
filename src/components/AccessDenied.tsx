/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { usePlatform } from '../store';
import { ROLE_LABELS, UserRole } from '../permissions';
import * as Lucide from 'lucide-react';

interface AccessDeniedProps {
  requiredPermission?: string;
}

/**
 * Visually engaging "Professional Polish" 403 Access Denied state handler.
 * Adheres to strict accessibility standards and typography principles.
 */
export default function AccessDenied({ requiredPermission }: AccessDeniedProps) {
  const { currentUser } = usePlatform();
  const activeRoleLabel = ROLE_LABELS[currentUser.role as UserRole] || currentUser.role;

  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] p-8 text-center animate-fade-in" id="access_denied_frame">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl p-8 shadow-xs hover:shadow-md transition-shadow">
        
        {/* Core visual icon block indicating permission constraints */}
        <div className="mx-auto w-14 h-14 bg-rose-50 border border-rose-100 rounded-full flex items-center justify-center text-rose-500 mb-6 animate-pulse">
          <Lucide.ShieldAlert className="w-7 h-7" id="icon_shield_alert" />
        </div>

        {/* Dynamic Display messages */}
        <h2 className="text-xl font-bold text-slate-900 tracking-tight leading-snug">
          Restricted Portal Access
        </h2>
        <p className="text-xs text-slate-500 mt-2">
          Your active login session does not possess the requisite privilege levels to access this SaaS system node.
        </p>

        {/* Security parameters specs for full transparency and debugging */}
        <div className="mt-6 border border-slate-100 bg-slate-50/50 rounded-xl p-4.5 text-left text-xs font-mono space-y-2.5">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Current Session Role:</span>
            <span className="bg-slate-200 text-slate-700 font-semibold px-2 py-0.5 rounded text-[10px] uppercase">
              {activeRoleLabel}
            </span>
          </div>
          {requiredPermission && (
            <div className="flex justify-between items-start gap-4">
              <span className="text-slate-400 shrink-0">Required Privilege:</span>
              <span className="bg-rose-50 border border-rose-100 text-rose-700 font-semibold px-2 py-0.5 rounded text-[10px] truncate text-right">
                {requiredPermission}
              </span>
            </div>
          )}
        </div>

        {/* Interactive resolution guide */}
        <div className="mt-6 text-xs text-slate-500 flex items-center justify-center gap-2">
          <Lucide.Info className="w-4 h-4 text-indigo-500 shrink-0 animate-bounce" />
          <span>Use the top navigation role switcher to toggle credentials in real-time.</span>
        </div>

      </div>
    </div>
  );
}
