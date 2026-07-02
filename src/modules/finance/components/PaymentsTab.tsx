/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../../../store';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';
import { PaymentMethod } from '../types';

export default function PaymentsTab({ academicYearId }: { academicYearId: string }) {
  const { activeTenant } = usePlatform();
  const { data: payments, isLoading: loadingPayments } = financeService.usePayments();
  const { data: invoices, isLoading: loadingInvoices } = financeService.useInvoices(academicYearId);
  const submitPaymentMutation = financeService.useSubmitPayment();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    invoiceId: '',
    amount: '',
    method: 'cash' as PaymentMethod,
    reference: '',
  });

  const selectedInvoice = invoices?.find(i => i.id === formData.invoiceId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !formData.amount) return;

    submitPaymentMutation.mutate({
      schoolId: activeTenant.id,
      invoiceId: selectedInvoice.id,
      studentId: selectedInvoice.studentId,
      amount: Number(formData.amount),
      method: formData.method,
      reference: formData.reference,
      paymentDate: new Date().toISOString(),
      recordedBy: 'STF-501', // Mock user
    }, {
      onSuccess: () => {
        setShowForm(false);
        setFormData({ invoiceId: '', amount: '', method: 'cash', reference: '' });
      }
    });
  };

  const pendingInvoices = invoices?.filter(i => ['pending', 'partial', 'overdue'].includes(i.status)) || [];

  if (loadingPayments || loadingInvoices) return <div className="p-8 text-center text-slate-500">Loading payments...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Cashier Console</h3>
          <p className="text-xs text-slate-500">Record incoming payments attached to valid student invoices.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          {showForm ? <Lucide.X className="w-4 h-4" /> : <Lucide.Plus className="w-4 h-4" />}
          <span>{showForm ? 'Close Terminal' : 'Receive Payment'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-50 border border-indigo-100 p-6 rounded-xl shadow-inner mb-6 flex flex-col gap-5">
          <h4 className="font-bold text-indigo-900 border-b border-indigo-200 pb-2">Record Transaction</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
               <label className="block text-xs font-bold text-slate-700 mb-1">Target Invoice</label>
               <select 
                 value={formData.invoiceId}
                 onChange={e => setFormData({...formData, invoiceId: e.target.value})}
                 className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
                 required
               >
                 <option value="">-- Select Pending Invoice --</option>
                 {pendingInvoices.map(inv => (
                   <option key={inv.id} value={inv.id}>
                     {inv.invoiceNumber} - Student {inv.studentId} (Bal: ${(inv.netAmount - inv.amountPaid).toFixed(2)})
                   </option>
                 ))}
               </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
              <select 
                value={formData.method}
                onChange={e => setFormData({...formData, method: e.target.value as PaymentMethod})}
                className="w-full border border-slate-300 rounded px-3 py-2 bg-white"
              >
                <option value="cash">Cash</option>
                <option value="transfer">Bank Transfer</option>
                <option value="mobile_money">Mobile Money</option>
              </select>
            </div>

             <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tendered Amount</label>
              <input 
                type="number" 
                min="0.01" 
                step="0.01" 
                max={selectedInvoice ? selectedInvoice.netAmount - selectedInvoice.amountPaid : undefined}
                value={formData.amount} 
                onChange={e => setFormData({...formData, amount: e.target.value})} 
                className="w-full border border-slate-300 rounded px-3 py-2" 
                required 
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Transaction Ref (If Digital)</label>
              <input type="text" value={formData.reference} onChange={e => setFormData({...formData, reference: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" placeholder="e.g. TXN-12345" />
            </div>
            {submitPaymentMutation.isError && (
               <div className="text-red-600 text-xs font-bold">
                 Error: {(submitPaymentMutation.error as Error).message}
               </div>
            )}
            <div className="flex justify-end h-full items-end pt-4 lg:pt-0">
               <button type="submit" disabled={submitPaymentMutation.isPending || !formData.invoiceId} className="bg-green-600 text-white font-bold text-sm px-6 py-2.5 rounded-lg cursor-pointer hover:bg-green-700 transition w-full lg:w-auto">
                 {submitPaymentMutation.isPending ? 'Processing...' : 'Confirm Transaction'}
               </button>
            </div>
          </div>
        </form>
      )}

      {/* List of payments */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h4 className="font-bold text-slate-700 text-sm">Ledger Entries</h4>
          <span className="text-xs text-slate-500 font-mono">Showing all historical transactions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-bold text-slate-700">Date</th>
                <th className="px-6 py-3 font-bold text-slate-700">Payment ID</th>
                <th className="px-6 py-3 font-bold text-slate-700">Invoice Link</th>
                <th className="px-6 py-3 font-bold text-slate-700">Method</th>
                <th className="px-6 py-3 font-bold text-slate-700 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {payments?.slice().reverse().map(payment => (
                <tr key={payment.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-xs font-mono text-slate-500">
                    {new Date(payment.paymentDate).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{payment.id}</div>
                    {payment.reference && <div className="text-[10px] text-slate-400">Ref: {payment.reference}</div>}
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-600 text-xs">
                    {payment.invoiceId}
                  </td>
                  <td className="px-6 py-4">
                    <span className="uppercase text-[10px] tracking-wider font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded inline-block">
                      {payment.method.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-green-700 text-base">
                    +${payment.amount.toFixed(2)}
                  </td>
                </tr>
              ))}
              {payments?.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-slate-500">No payment records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
