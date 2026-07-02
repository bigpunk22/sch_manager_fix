/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../../store';
import * as Lucide from 'lucide-react';
import { Tenant } from '../../types';

export default function SaaSAdmin() {
  const { currentUser, tenants, updateTenant } = usePlatform();

  if (currentUser.role !== 'super_admin') {
    return (
      <div className="flex justify-center items-center h-64 flex-col text-center">
        <Lucide.ShieldAlert className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-800">Global SaaS Admin Access Required</h2>
        <p className="text-sm text-slate-500 mt-2">You do not have the required permissions to view this module.</p>
      </div>
    );
  }

  const toggleBillingStatus = (id: string, currentStatus: string) => {
    let nextStatus: 'ACTIVE' | 'GRACE' | 'SUSPENDED' | 'OVERDUE' = 'ACTIVE';
    if (currentStatus === 'ACTIVE') nextStatus = 'SUSPENDED';
    else if (currentStatus === 'SUSPENDED') nextStatus = 'GRACE';
    else if (currentStatus === 'GRACE') nextStatus = 'OVERDUE';
    else if (currentStatus === 'OVERDUE') nextStatus = 'ACTIVE';

    updateTenant(id, { billingState: nextStatus });
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400">
             <Lucide.Server className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight font-sans text-white">
              Global SaaS Admin Platform
            </h2>
            <p className="text-xs text-slate-400 font-medium mt-1">
              Manage school tenants, billing states, and active subscriptions.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 font-bold text-slate-700 flex items-center justify-between">
          <span>Registered School Tenants</span>
          <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">{tenants.length} Active Tenants</span>
        </div>
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-white border-b border-slate-100 text-xs uppercase tracking-widest font-bold text-slate-500">
            <tr>
              <th className="px-6 py-4">School ID / Name</th>
              <th className="px-6 py-4">School Code</th>
              <th className="px-6 py-4">Subdomain</th>
              <th className="px-6 py-4">Tier</th>
              <th className="px-6 py-4">Billing State</th>
              <th className="px-6 py-4 text-right">Admin Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {tenants.map(item => (
              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-800">{item.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono tracking-wider">{item.id}</div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-[10px] font-mono font-bold bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded">
                    {item.code}
                  </span>
                </td>
                <td className="px-6 py-4 font-mono text-slate-600">{item.subdomain}.sms.cloud</td>
                <td className="px-6 py-4 text-slate-700 uppercase tracking-wider text-[10px] font-bold">
                  {item.tier}
                </td>
                <td className="px-6 py-4">
                   <div className="flex items-center gap-2">
                     <div className={`w-2 h-2 rounded-full ${item.billingState === 'ACTIVE' ? 'bg-green-500' : item.billingState === 'GRACE' ? 'bg-amber-400' : 'bg-red-500'}`}></div>
                     <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${item.billingState === 'ACTIVE' ? 'bg-green-100 text-green-700' : item.billingState === 'GRACE' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                        {item.billingState}
                     </span>
                   </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => toggleBillingStatus(item.id, item.billingState)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer">
                    Cycle Billing Status
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
