/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolFinance } from '../hooks/useFinance';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell rendering transaction matrices.
 */
export function FinanceModuleShell({ schoolId }: Props): React.ReactElement {
  const { invoices, isLoading, isError, error, makePayment, isPaying } = useSchoolFinance(schoolId);

  if (isLoading) {
    return <div id="finance_loading_shell">Retrieving Student Invoicing ledger and tax balance matrix...</div>;
  }

  if (isError) {
    return (
      <div id="finance_error_shell" className="text-red-600">
        Fatal: Failed to load transactions context. Trace: {error?.message}
      </div>
    );
  }

  const handlePay = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get('amount') as string);
    const iId = formData.get('invoiceId') as string;

    await makePayment({
      invoiceId: iId,
      amountReceived: amount,
      paymentMethod: 'BANK_TRANSFER',
    });
    e.currentTarget.reset();
  };

  return (
    <div id="finance_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Financial Operations & Invoicing</h3>
        <p className="text-xs text-slate-500 font-mono">Invoice transaction state cycles</p>
      </div>

      <div className="pt-2">
        <h4>Recent Issued Invoices</h4>
        {invoices.length === 0 ? (
          <p className="text-xs text-slate-500">No invoices generated.</p>
        ) : (
          <ul className="text-xs font-mono space-y-1">
            {invoices.map((inv) => (
              <li key={inv.id}>
                - Invoice ID: {inv.id} - Amount: {inv.totalAmount} (Paid: {inv.paidAmount}) - [{inv.status}]
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={handlePay} className="space-y-2 pt-4 border-t">
        <h5 className="text-xs font-bold">Fast Cash Desk Entry</h5>
        <div className="grid grid-cols-2 gap-2">
          <input
            name="invoiceId"
            placeholder="Invoice ID"
            required
            className="border text-xs p-1 rounded"
          />
          <input
            name="amount"
            type="number"
            placeholder="Received Amount"
            required
            className="border text-xs p-1 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={isPaying}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          {isPaying ? 'Processing Payment Transaction...' : 'Receive Payment'}
        </button>
      </form>
    </div>
  );
}
