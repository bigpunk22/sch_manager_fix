/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { usePlatform } from '../store';
import { setupService } from './school-setup/services/setupService';
import OverviewTab from './finance/components/OverviewTab';
import FeesTab from './finance/components/FeesTab';
import InvoicesTab from './finance/components/InvoicesTab';
import PaymentsTab from './finance/components/PaymentsTab';
import ReceiptsTab from './finance/components/ReceiptsTab';
import DebtorsTab from './finance/components/DebtorsTab';
import TransportTab from './finance/components/TransportTab';
import * as Lucide from 'lucide-react';
import { PERMISSIONS } from '../permissions';

type FinanceTab = 'overview' | 'fees' | 'invoices' | 'payments' | 'receipts' | 'debtors' | 'transport';

export default function Finance() {
  const { currentUser } = usePlatform();

  // Active Session Year state
  const [selectedYearId, setSelectedYearId] = useState('ay-2025');
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview');

  // Load registered school years to pick term context
  const { data: schoolYears, isLoading: loadingYears } = setupService.useAcademicYears();

  useEffect(() => {
    if (schoolYears && schoolYears.length > 0 && !selectedYearId) {
      setSelectedYearId(schoolYears[0].id);
    }
  }, [schoolYears, selectedYearId]);

  if (loadingYears) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
        <span>Loading financial engines...</span>
      </div>
    );
  }

  const activeYearObj = schoolYears?.find((y) => y.id === selectedYearId);

  // Tabs definitions with metadata
  const tabsConfig = [
    { id: 'overview', label: 'Dashboard Ledger', icon: Lucide.Activity, permission: PERMISSIONS.FINANCE_VIEW },
    { id: 'fees', label: 'Fee Structures', icon: Lucide.Landmark, permission: PERMISSIONS.FINANCE_CREATE },
    { id: 'invoices', label: 'Student Invoices', icon: Lucide.Receipt, permission: PERMISSIONS.DASHBOARD_VIEW },
    { id: 'payments', label: 'Receive Payments', icon: Lucide.CreditCard, permission: PERMISSIONS.FINANCE_CREATE },
    { id: 'receipts', label: 'Official Receipts', icon: Lucide.FileCheck2, permission: PERMISSIONS.DASHBOARD_VIEW },
    { id: 'debtors', label: 'Debt Tracking', icon: Lucide.AlertTriangle, permission: PERMISSIONS.FINANCE_VIEW },
    { id: 'transport', label: 'Transport Billing', icon: Lucide.Bus, permission: PERMISSIONS.TRANSPORT_VIEW },
  ];

  const visibleTabs = tabsConfig.filter(
    (tab) => currentUser?.permissions.includes(tab.permission) || currentUser?.permissions.includes('*')
  );

  const permissionsKey = currentUser?.permissions?.join(',') || '';

  useEffect(() => {
    const isTabVisible = visibleTabs.some(t => t.id === activeTab);
    if (visibleTabs.length > 0 && !isTabVisible) {
      setActiveTab(visibleTabs[0].id as FinanceTab);
    }
  }, [permissionsKey, activeTab]);

  return (
    <div className="space-y-6" id="finance_layout">
      
      <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight font-sans">
            Bursary & Financial Engine
          </h2>
          <p className="text-xs text-slate-450 font-semibold mt-1">
            Configure fee schemes, process collections, and audit debts for the current period.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right flex flex-col">
            <span className="text-[8px] uppercase font-bold text-slate-400 font-mono">Ledger Context</span>
            <span className="text-xs font-bold text-slate-700 font-sans leading-none mt-0.5">
              {activeYearObj?.name || 'Active Session'}
            </span>
          </div>

          <select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="border border-slate-250 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-indigo-505 bg-slate-50 text-slate-705 tracking-wide font-sans cursor-pointer"
          >
            {schoolYears?.map((y) => (
              <option key={y.id} value={y.id}>
                Ledger Year {y.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="border-b border-slate-200 flex flex-wrap gap-2 print:hidden scrollbar-none overflow-x-auto">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
             <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as FinanceTab)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-bold text-xs transition-all relative cursor-pointer ${
                isActive
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {activeTab === 'overview' && <OverviewTab academicYearId={selectedYearId} />}
        {activeTab === 'fees' && <FeesTab academicYearId={selectedYearId} />}
        {activeTab === 'invoices' && <InvoicesTab academicYearId={selectedYearId} />}
        {activeTab === 'payments' && <PaymentsTab academicYearId={selectedYearId} />}
        {activeTab === 'receipts' && <ReceiptsTab />}
        {activeTab === 'debtors' && <DebtorsTab academicYearId={selectedYearId} />}
        {activeTab === 'transport' && <TransportTab academicYearId={selectedYearId} />}
      </div>
    </div>
  );
}
