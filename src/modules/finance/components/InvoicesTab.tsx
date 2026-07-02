/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';
import { InvoiceStatus } from '../types';

export default function InvoicesTab({ academicYearId }: { academicYearId: string }) {
  const { data: invoices, isLoading } = financeService.useInvoices(academicYearId);
  const generateMutation = financeService.useGenerateInvoices();
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | 'all'>('all');

  const handleGenerate = () => {
    generateMutation.mutate({ academicYearId });
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading master ledger...</div>;

  const filteredInvoices = invoices?.filter(i => filterStatus === 'all' || i.status === filterStatus) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="font-bold text-slate-800">Term Invoices</h3>
          <p className="text-xs text-slate-500">Manage billed student accounts and monitor due balances.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
          
          <button 
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50 flex-1 md:flex-none justify-center"
          >
            <Lucide.RefreshCw className={`w-4 h-4 ${generateMutation.isPending ? 'animate-spin' : ''}`} />
            <span>Generate Billings</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-bold text-slate-700">Invoice No.</th>
                <th className="px-6 py-3 font-bold text-slate-700">Student ID</th>
                <th className="px-6 py-3 font-bold text-slate-700">Due Date</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-right">Net Total</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-right">Amount Paid</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredInvoices.map(inv => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors cursor-default">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{inv.invoiceNumber}</div>
                    <div className="text-xs text-slate-400">Class {inv.classId}</div>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-600 text-xs">
                    {inv.studentId}
                  </td>
                  <td className="px-6 py-4">
                    {new Date(inv.dueDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-slate-800">
                    ${inv.netAmount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-green-700">
                    ${inv.amountPaid.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      inv.status === 'paid' ? 'bg-green-100 text-green-700' :
                      inv.status === 'partial' ? 'bg-amber-100 text-amber-700' :
                      inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr><td colSpan={6} className="text-center py-10 text-slate-500">No invoices found matching criteria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
