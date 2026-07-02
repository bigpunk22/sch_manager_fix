/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';

export default function ReceiptsTab() {
  const { data: receipts, isLoading } = financeService.useReceipts();

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading receipts...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-slate-800">Generated Receipts</h3>
        <p className="text-xs text-slate-500">Officially verified payment acknowledgments ready for print.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {receipts?.slice().reverse().map(receipt => (
          <div key={receipt.id} className="bg-white border text-sm border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
               <div className="font-bold tracking-widest uppercase text-xs">Official Receipt</div>
               <Lucide.Printer className="w-4 h-4 cursor-pointer hover:text-indigo-300 transition-colors" title="Print Receipt" />
            </div>
            <div className="p-5 space-y-4 relative overflow-hidden">
               {/* Watermark */}
               <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none transform translate-x-4 translate-y-4">
                  <Lucide.ShieldCheck className="w-32 h-32" />
               </div>

               <div className="flex justify-between items-start">
                 <div>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Receipt No.</p>
                   <p className="font-bold text-slate-800 font-mono">{receipt.receiptNumber}</p>
                 </div>
                 <div className="text-right">
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Date Issued</p>
                   <p className="font-bold text-slate-800 text-xs">{new Date(receipt.createdAt).toLocaleDateString()}</p>
                 </div>
               </div>
               
               <div className="pt-2 border-t border-dashed border-slate-200">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Billed To (Student ID)</p>
                  <p className="font-bold text-slate-700 font-mono">{receipt.studentId}</p>
               </div>
               
               <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Applied To Invoice</p>
                  <p className="font-bold text-slate-700 font-mono">{receipt.invoiceId}</p>
               </div>
               
               <div className="pt-4 border-t border-slate-200 flex justify-between items-end">
                 <span className="font-bold text-slate-500 uppercase tracking-widest text-xs">Amount Received</span>
                 <span className="text-2xl font-black text-indigo-700 tracking-tight">${receipt.amount.toFixed(2)}</span>
               </div>
            </div>
          </div>
        ))}
        {receipts?.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-400">
             No receipts recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
