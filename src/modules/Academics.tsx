/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { usePlatform } from '../store';
import { setupService } from './school-setup/services/setupService';
import AttendanceTab from './academics/components/AttendanceTab';
import ScoresTab from './academics/components/ScoresTab';
import AssessmentsTab from './academics/components/AssessmentsTab';
import GradingTab from './academics/components/GradingTab';
import ApprovalsTab from './academics/components/ApprovalsTab';
import ReportsTab from './academics/components/ReportsTab';
import * as Lucide from 'lucide-react';
import { PERMISSIONS } from '../permissions';

type AcademicsTab = 'attendance' | 'scores' | 'assessments' | 'grading' | 'approvals' | 'reports';

export default function Academics() {
  const { currentUser } = usePlatform();

  // Active Session Year state
  const [selectedYearId, setSelectedYearId] = useState('ay-2025'); // Default matching seeded people records
  const [activeTab, setActiveTab] = useState<AcademicsTab>('attendance');

  // Load registered school years
  const { data: schoolYears, isLoading: loadingYears } = setupService.useAcademicYears();

  // Auto-pick first year if loaded and empty
  useEffect(() => {
    if (schoolYears && schoolYears.length > 0 && !selectedYearId) {
      setSelectedYearId(schoolYears[0].id);
    }
  }, [schoolYears, selectedYearId]);

  if (loadingYears) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mb-2" />
        <span>Loading academic ledgers...</span>
      </div>
    );
  }

  const activeYearObj = schoolYears?.find((y) => y.id === selectedYearId);

  // Tabs definitions with metadata
  const tabsConfig = [
    { id: 'attendance', label: 'Attendance Workspace', icon: Lucide.CalendarDays, permission: PERMISSIONS.ATTENDANCE_VIEW },
    { id: 'scores', label: 'Spreadsheet Gradebook', icon: Lucide.Grid3X3, permission: PERMISSIONS.SCORES_VIEW },
    { id: 'assessments', label: 'Evaluation Weights', icon: Lucide.Sliders, permission: PERMISSIONS.SCORES_VIEW },
    { id: 'grading', label: 'Grades Thresholds', icon: Lucide.Hash, permission: PERMISSIONS.SCORES_VIEW },
    { id: 'approvals', label: 'Supervisor Approvals', icon: Lucide.ShieldCheck, permission: PERMISSIONS.RESULTS_PUBLISH },
    { id: 'reports', label: 'Transcript Report Cards', icon: Lucide.FileText, permission: PERMISSIONS.SCORES_VIEW },
  ];

  // Filter tabs that are visible/authorized for this user based on their dynamic permission nodes!
  const visibleTabs = tabsConfig.filter(
    (tab) => currentUser?.permissions.includes(tab.permission) || currentUser?.permissions.includes('*')
  );

  return (
    <div className="space-y-6" id="academics_layout">
      
      {/* Top Session Management Bar */}
      <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight font-sans">
            Academic Operations Workspace
          </h2>
          <p className="text-xs text-slate-450 font-semibold mt-1">
            Maintain daily rosters, enter component grades, and audit certification registers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="block text-[8px] uppercase font-bold text-slate-400 font-mono">Academic Session Context</span>
            <span className="text-xs font-bold text-slate-700 font-sans mt-0.5 block leading-none">
              {activeYearObj?.name || 'Active Term Session'}
            </span>
          </div>

          <select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="border border-slate-250 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-indigo-505 bg-slate-50 text-slate-705 tracking-wide font-sans cursor-pointer"
          >
            {schoolYears?.map((y) => (
              <option key={y.id} value={y.id}>
                Session Year {y.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Sub-Systems Workspace Tabs */}
      <div className="border-b border-slate-200 flex flex-wrap gap-2 print:hidden scrollbar-none overflow-x-auto">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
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

      {/* Render Workspace Tab View Panels */}
      <div className="mt-4">
        {activeTab === 'attendance' && <AttendanceTab academicYearId={selectedYearId} />}
        {activeTab === 'scores' && <ScoresTab academicYearId={selectedYearId} />}
        {activeTab === 'assessments' && <AssessmentsTab academicYearId={selectedYearId} />}
        {activeTab === 'grading' && <GradingTab academicYearId={selectedYearId} />}
        {activeTab === 'approvals' && <ApprovalsTab academicYearId={selectedYearId} />}
        {activeTab === 'reports' && <ReportsTab academicYearId={selectedYearId} />}
      </div>

    </div>
  );
}
