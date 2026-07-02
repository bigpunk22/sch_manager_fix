/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../store';
import DashboardReportsTab from './reports/components/DashboardReportsTab';
import AcademicReportsTab from './reports/components/AcademicReportsTab';
import ExportEngineTab from './reports/components/ExportEngineTab';
import * as Lucide from 'lucide-react';
import { PERMISSIONS } from '../permissions';

type ReportTab = 'dashboard' | 'academic' | 'export';

export default function Reports() {
  const { currentUser } = usePlatform();
  const [activeTab, setActiveTab] = useState<ReportTab>('dashboard');

  const tabsConfig = [
    { id: 'dashboard', label: 'Analytics Hub', icon: Lucide.PieChart, permission: PERMISSIONS.DASHBOARD_VIEW },
    { id: 'academic', label: 'Academic & Attendance Insights', icon: Lucide.Activity, permission: PERMISSIONS.REPORTS_VIEW },
    { id: 'export', label: 'Export Engine', icon: Lucide.FileOutput, permission: PERMISSIONS.REPORTS_VIEW },
  ];

  const visibleTabs = tabsConfig.filter(
    (tab) => currentUser?.permissions.includes(tab.permission) || currentUser?.permissions.includes('*')
  );

  const permissionsKey = currentUser?.permissions?.join(',') || '';

  // Ensure active tab is visible safely via hook lifecycle
  React.useEffect(() => {
    const isTabVisible = visibleTabs.some(t => t.id === activeTab);
    if (visibleTabs.length > 0 && !isTabVisible) {
      setActiveTab(visibleTabs[0].id as ReportTab);
    }
  }, [permissionsKey, activeTab]);

  return (
    <div className="space-y-6" id="reports_layout">
      
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/20 rounded-xl text-emerald-400">
             <Lucide.BarChart3 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight font-sans text-white">
              Reporting & Analytics Engine
            </h2>
            <p className="text-xs text-slate-400 font-medium mt-1">
              Data visualization, term insights, and document exports generation.
            </p>
          </div>
        </div>
      </div>

      <div className="border-b border-slate-200 flex flex-wrap gap-2 print:hidden scrollbar-none overflow-x-auto">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ReportTab)}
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
        {activeTab === 'dashboard' && <DashboardReportsTab />}
        {activeTab === 'academic' && <AcademicReportsTab />}
        {activeTab === 'export' && <ExportEngineTab />}
      </div>

    </div>
  );
}
