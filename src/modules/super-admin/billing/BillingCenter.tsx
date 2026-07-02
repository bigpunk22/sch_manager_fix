/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { usePlatform } from '../../../store';
import { superAdminService } from '../services/superAdminService';
import { School, Invoice, BillingState } from '../types';
import * as Lucide from 'lucide-react';

export default function BillingCenter() {
  const { tenants, updateTenant } = usePlatform();

  // Component state pools
  const [schools, setSchools] = useState<School[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  
  // Generator form fields state
  const [targetSchoolId, setTargetSchoolId] = useState('');
  const [activeStudents, setActiveStudents] = useState<number>(0);
  const [termPeriod, setTermPeriod] = useState('Term 2 2026');
  const [pricePerStudent, setPricePerStudent] = useState<number>(10);

  // Status notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState<'ALL' | 'PENDING' | 'PAID' | 'OVERDUE'>('ALL');

  const syncSaaSPlaneData = () => {
    const list = superAdminService.getSchools();
    const invList = superAdminService.getInvoices();
    setSchools(list);
    setInvoices(invList);

    // Sync back to platform store
    list.forEach(item => {
      const existing = tenants.find(t => t.id === item.id);
      if (existing && existing.billingState !== item.status) {
        updateTenant(item.id, { 
          billingState: item.status, 
          status: item.status === 'SUSPENDED' ? 'suspended' : 'active'
        });
      }
    });
  };

  useEffect(() => {
    syncSaaSPlaneData();
  }, []);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSchoolId) {
      setErrorMsg('Validation Failed: Please select a school tenant to bill.');
      return;
    }
    if (activeStudents <= 0) {
      setErrorMsg('Validation Failed: Active student headcount must exceed zero.');
      return;
    }

    try {
      setErrorMsg('');
      setSuccessMsg('');
      const match = schools.find(s => s.id === targetSchoolId);
      
      const inv = await superAdminService.generateInvoice(
        targetSchoolId,
        activeStudents,
        pricePerStudent,
        termPeriod
      );

      setSuccessMsg(`Successfully generated invoice ${inv.id} for ${match?.name || targetSchoolId} totaling $${inv.totalAmount.toLocaleString()}`);
      syncSaaSPlaneData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleConfirmPay = async (invoiceId: string) => {
    if (window.confirm('Confirm wire transfer receipt? This manually registers payment on the SaaS ledger and unlocks school access.')) {
      try {
        await superAdminService.confirmPayment(invoiceId);
        syncSaaSPlaneData();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const setInvoiceToOverdue = async (invoiceId: string) => {
    try {
      await superAdminService.toggleInvoiceStatus(invoiceId, 'OVERDUE');
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getInvoiceStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'PAID': return 'bg-emerald-50 text-emerald-800 border-emerald-250 font-bold';
      case 'PENDING': return 'bg-amber-50 text-amber-800 border-amber-250';
      case 'OVERDUE': return 'bg-red-50 text-red-800 border-red-250 font-extrabold';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    if (invoiceFilterStatus === 'ALL') return true;
    return inv.status === invoiceFilterStatus;
  });

  return (
    <div className="space-y-6" id="billing_center_viewport">
      
      {/* Tab breadcrumb info block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight font-sans">
            SaaS Billing Workspace
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manual invoice generator matrix based on student volumes multiplier.
          </p>
        </div>
        
        <div className="flex gap-2">
          <span className="bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-bold px-3 py-1 bg-amber-50/40 rounded-lg flex items-center gap-1">
            <Lucide.Coins className="w-3.5 h-3.5 text-amber-600 animate-bounce" />
            <span>Formula: Students × $10/term</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Invoice generator card */}
        <div className="bg-white border text-xs rounded-xl p-5 shadow-sm lg:col-span-1 space-y-4">
          <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400">Invoice parameters Setup</h3>
          
          {successMsg && (
            <div className="bg-emerald-50 text-emerald-850 border border-emerald-200 p-3.5 rounded-lg flex gap-2">
              <Lucide.Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <span className="font-medium leading-tight">{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 text-rose-850 border border-rose-200 p-3.5 rounded-lg flex gap-2">
              <Lucide.AlertOctagon className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span className="font-medium leading-tight">{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleGenerateInvoice} className="space-y-4">
            <div className="space-y-1">
              <label className="font-bold text-slate-655 uppercase tracking-wide text-[9px] font-mono">School Tenant Node</label>
              <select 
                value={targetSchoolId}
                onChange={(e) => {
                  const sId = e.target.value;
                  setTargetSchoolId(sId);
                  const matched = schools.find(s => s.id === sId);
                  if (matched) {
                    setActiveStudents(matched.studentCount);
                  }
                }}
                className="w-full border rounded-lg p-2 bg-slate-50 font-bold focus:outline-none focus:border-indigo-505 cursor-pointer"
              >
                <option value="">-- Choose School Tenant --</option>
                {schools.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.studentCount} active)</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-655 uppercase tracking-wide text-[9px] font-mono">Academic Block Term</label>
              <input 
                type="text"
                required
                value={termPeriod}
                onChange={(e) => setTermPeriod(e.target.value)}
                className="w-full border rounded-lg p-2 bg-slate-50 font-semibold text-slate-800 text-xs focus:outline-none focus:border-indigo-505"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-655 uppercase tracking-wide text-[9px] font-mono">Students Multiplier headcount</label>
              <input 
                type="number"
                min="1"
                required
                value={activeStudents || ''}
                onChange={(e) => setActiveStudents(parseInt(e.target.value) || 0)}
                className="w-full border rounded-lg p-2 bg-slate-50 font-bold font-mono text-xs focus:outline-none focus:border-indigo-505"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-655 uppercase tracking-wide text-[9px] font-mono">Rate per student ($)</label>
              <input 
                type="number"
                min="1"
                required
                value={pricePerStudent || ''}
                onChange={(e) => setPricePerStudent(parseInt(e.target.value) || 0)}
                className="w-full border rounded-lg p-2 bg-slate-50 font-bold font-mono text-xs focus:outline-none focus:border-indigo-505 animate-pulse"
              />
            </div>

            <div className="border bg-slate-50 rounded-xl p-3 space-y-1">
              <p className="font-bold leading-none text-slate-455 text-[9px] uppercase tracking-wider font-mono">Total Balance Sum</p>
              <p className="text-lg font-black text-slate-805 font-mono pt-1">
                = ${(activeStudents * pricePerStudent).toLocaleString()}.00
              </p>
            </div>

            <button 
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-705 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer select-none"
            >
              Generate Pending Invoice
            </button>
          </form>

        </div>

        {/* Invoices list card */}
        <div className="bg-white border rounded-xl p-5 shadow-sm lg:col-span-2 space-y-4 text-xs">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400">Statement Ledgers</h3>
            <div className="flex bg-slate-100 p-0.5 rounded-lg border text-[10px] font-bold">
              {['ALL', 'PENDING', 'PAID', 'OVERDUE'].map(cf => (
                <button 
                  key={cf}
                  onClick={() => setInvoiceFilterStatus(cf as any)}
                  className={`px-2 py-0.5 rounded cursor-pointer ${invoiceFilterStatus === cf ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  {cf}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {filteredInvoices.map(inv => {
              const matched = schools.find(s => s.id === inv.schoolId);
              return (
                <div key={inv.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="font-mono text-slate-900 leading-none">{inv.id}</strong>
                      <span className={`px-1.5 py-0.5 rounded border text-[8px] font-black tracking-wider uppercase ${getInvoiceStatusColor(inv.status)}`}>
                        {inv.status}
                      </span>
                    </div>
                    <p className="font-bold text-slate-800 text-[11px] mt-1.5 leading-tight">{matched?.name || inv.schoolId}</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{inv.academicPeriod} · {inv.totalStudents} students</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <strong className="font-mono text-slate-800 font-bold block text-right">${inv.totalAmount.toLocaleString()}</strong>
                    {inv.status !== 'PAID' && (
                      <button 
                        onClick={() => handleConfirmPay(inv.id)}
                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] rounded uppercase select-none cursor-pointer"
                      >
                        Confirm wire
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredInvoices.length === 0 && (
              <p className="text-center p-8 text-slate-400 italic">No statement records match filter criteria.</p>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
