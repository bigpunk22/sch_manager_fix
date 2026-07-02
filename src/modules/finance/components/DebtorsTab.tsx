/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';

export default function DebtorsTab({ academicYearId }: { academicYearId: string }) {
  const { data: debtors, isLoading } = financeService.useDebtors(academicYearId);

  if (isLoading) return <div className="p-8 text-center text-slate-500">Compiling debt registry...</div>;

  const totalOutstanding = debtors?.reduce((sum, inv) => sum + (inv.netAmount - inv.amountPaid), 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-red-700">Outstanding Debtors List</h3>
          <p className="text-xs text-slate-500">Track students with overdue and pending invoice balances.</p>
        </div>
        
        <div className="bg-red-50 border border-red-100 px-4 py-2 rounded-lg flex items-center gap-3">
          <Lucide.AlertOctagon className="w-5 h-5 text-red-600" />
          <div>
            <p className="text-[10px] uppercase font-bold text-red-500 tracking-wide">Total Unrecovered</p>
            <p className="text-lg font-black text-red-700 leading-none">${totalOutstanding.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-red-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-red-50/50 border-b border-red-100">
              <tr>
                <th className="px-6 py-3 font-bold text-slate-700">Student ID</th>
                <th className="px-6 py-3 font-bold text-slate-700">Class Link</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-center">Invoice Ref</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-right">Owed Balance</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-center">Age/Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {debtors?.map(inv => {
                const balance = inv.netAmount - inv.amountPaid;
                const isOverdue = inv.status === 'overdue';
                
                return (
                  <tr key={inv.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-800">
                      {inv.studentId}
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-xs">
                      {inv.classId}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer">{inv.invoiceNumber}</span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-red-600 text-base">
                      ${balance.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isOverdue ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {debtors?.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-slate-500">No outstanding debts for this term!</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
