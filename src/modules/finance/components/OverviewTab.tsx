/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';

export default function OverviewTab({ academicYearId }: { academicYearId: string }) {
  const { data: invoices, isLoading: loadingInvoices } = financeService.useInvoices(academicYearId);
  const { data: payments, isLoading: loadingPayments } = financeService.usePayments();

  if (loadingInvoices || loadingPayments) {
    return <div className="p-10 text-center text-slate-500">Loading metrics...</div>;
  }

  const currentYearInvoices = invoices || [];
  
  const totalBilled = currentYearInvoices.reduce((sum, inv) => sum + inv.netAmount, 0);
  const totalCollected = currentYearInvoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const totalOutstanding = totalBilled - totalCollected;

  const collectionRate = totalBilled > 0 ? (totalCollected / totalBilled) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center gap-3 text-slate-500 mb-2 font-medium">
            <Lucide.FileText className="w-5 h-5" />
            <span className="text-sm">Total Billed</span>
          </div>
          <span className="text-2xl font-bold text-slate-800">${totalBilled.toLocaleString()}</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-green-200 shadow-sm flex flex-col bg-green-50/10">
          <div className="flex items-center gap-3 text-green-600 mb-2 font-medium">
            <Lucide.Wallet className="w-5 h-5" />
            <span className="text-sm">Total Collected</span>
          </div>
          <span className="text-2xl font-bold text-green-700">${totalCollected.toLocaleString()}</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-red-200 shadow-sm flex flex-col bg-red-50/10">
          <div className="flex items-center gap-3 text-red-600 mb-2 font-medium">
            <Lucide.TrendingDown className="w-5 h-5" />
            <span className="text-sm">Total Outstanding</span>
          </div>
          <span className="text-2xl font-bold text-red-700">${totalOutstanding.toLocaleString()}</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-blue-200 shadow-sm flex flex-col bg-blue-50/10">
          <div className="flex items-center gap-3 text-blue-600 mb-2 font-medium">
            <Lucide.PieChart className="w-5 h-5" />
            <span className="text-sm">Collection Rate</span>
          </div>
          <span className="text-2xl font-bold text-blue-700">{collectionRate.toFixed(1)}%</span>
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <div className="bg-white rounded-xl border border-slate-200 p-6">
           <h3 className="font-bold text-slate-800 mb-4 border-b pb-2">Recent Invoices</h3>
           <div className="space-y-3">
             {currentYearInvoices.slice(-5).reverse().map(inv => (
               <div key={inv.id} className="flex justify-between items-center text-sm">
                 <div>
                   <p className="font-semibold text-slate-700">{inv.invoiceNumber}</p>
                   <p className="text-xs text-slate-500">Student: {inv.studentId}</p>
                 </div>
                 <div className="text-right">
                   <p className="font-bold text-slate-800">${inv.netAmount}</p>
                   <p className={`text-xs font-bold uppercase ${inv.status === 'paid' ? 'text-green-600' : inv.status === 'partial' ? 'text-amber-600' : 'text-red-500'}`}>{inv.status}</p>
                 </div>
               </div>
             ))}
           </div>
         </div>

         <div className="bg-white rounded-xl border border-slate-200 p-6">
           <h3 className="font-bold text-slate-800 mb-4 border-b pb-2">Recent Payments</h3>
           <div className="space-y-3">
             {payments && payments.slice(-5).reverse().map(pay => (
               <div key={pay.id} className="flex justify-between items-center text-sm">
                 <div>
                   <p className="font-semibold text-slate-700">Inv: {pay.invoiceId}</p>
                   <p className="text-xs text-slate-500">{new Date(pay.paymentDate).toLocaleDateString()}</p>
                 </div>
                 <div className="text-right">
                   <p className="font-bold text-green-600">+${pay.amount}</p>
                   <p className="text-xs text-slate-400 font-mono uppercase">{pay.method}</p>
                 </div>
               </div>
             ))}
           </div>
         </div>
      </div>
    </div>
  );
}
