/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { setupService } from './school-setup/services/setupService';
import { usePlatform } from '../store';
import { PermissionGuard } from '../permissions';
import * as Lucide from 'lucide-react';

// Modular Workspace Sub-Tabs imports
import StudentsTab from './people/components/StudentsTab';
import ParentsTab from './people/components/ParentsTab';
import StaffTab from './people/components/StaffTab';
import ClassesTab from './people/components/ClassesTab';
import AssignmentsTab from './people/components/AssignmentsTab';

type PeopleTab = 'students' | 'parents' | 'staff' | 'classes' | 'assignments';

export default function People() {
  const { user } = usePlatform();
  const location = useLocation();

  // Load registered academic years from centralized Setup core
  const { data: academicYears, isLoading: loadingYears } = setupService.useAcademicYears();

  // Active Context bounds
  const [selectedYearId, setSelectedYearId] = useState<string>('');

  // Parse path to figure out the active tab (fallback to students)
  const getActiveTab = (): PeopleTab => {
    const path = location.pathname;
    if (path.includes('/people/students')) return 'students';
    if (path.includes('/people/parents')) return 'parents';
    if (path.includes('/people/staff')) return 'staff';
    if (path.includes('/people/classes')) return 'classes';
    if (path.includes('/people/assignments')) return 'assignments';
    return 'students';
  };

  const activeTab = getActiveTab();

  // Sync selected year with default 'active' term once loaded
  useEffect(() => {
    if (academicYears && academicYears.length > 0 && !selectedYearId) {
      const currentActive = academicYears.find((y) => y.status === 'active');
      if (currentActive) {
        setSelectedYearId(currentActive.id);
      } else {
        setSelectedYearId(academicYears[0].id);
      }
    }
  }, [academicYears, selectedYearId]);

  if (loadingYears) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-8 h-8 animate-spin text-indigo-600 mb-3" />
        <span>Initializing Workspace Environment catalogs...</span>
      </div>
    );
  }

  const selectedYear = academicYears?.find((y) => y.id === selectedYearId);

  return (
    <div className="space-y-6" id="people_ledger_workspace">
      
      {/* Central control header info */}
      <div className="border border-slate-205 bg-white p-6 rounded-xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-1.5">
            <Lucide.Users className="w-5 h-5 text-indigo-600" />
            <span>EduSaaS People Ledger Core</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Establish enrollees, guardian connections, staff assignments, and classrooms, scoped per academic year contexts.
          </p>
        </div>

        {/* Global Year context selection */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl max-w-sm flex items-center gap-2.5">
          <Lucide.CalendarDays className="w-4 h-4 text-indigo-600 shrink-0" />
          <div className="space-y-0.5">
            <label className="block text-[9px] uppercase font-bold text-slate-450 font-mono">Academic Session Context</label>
            <select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none pr-6 cursor-pointer"
            >
              {academicYears?.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.name} ({year.status.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Render active workspace panel */}
      <div className="mt-4">
        {selectedYearId ? (
          <div>
            {activeTab === 'students' && (
              <PermissionGuard permission="students.view">
                <StudentsTab academicYearId={selectedYearId} />
              </PermissionGuard>
            )}

            {activeTab === 'parents' && (
              <PermissionGuard permission="parents.view">
                <ParentsTab academicYearId={selectedYearId} />
              </PermissionGuard>
            )}

            {activeTab === 'staff' && (
              <PermissionGuard permission="staff.view">
                <StaffTab academicYearId={selectedYearId} />
              </PermissionGuard>
            )}

            {activeTab === 'classes' && (
              <PermissionGuard permission="school.view">
                <ClassesTab academicYearId={selectedYearId} />
              </PermissionGuard>
            )}

            {activeTab === 'assignments' && (
              <PermissionGuard permission="school.view">
                <AssignmentsTab academicYearId={selectedYearId} />
              </PermissionGuard>
            )}
          </div>
        ) : (
          <div className="p-8 border border-slate-200 bg-white rounded-xl text-center">
            <p className="text-xs text-rose-500 font-mono font-bold">No academic period defined in Setup vertical. Specify terms before managing enrollees.</p>
          </div>
        )}
      </div>

    </div>
  );
}
