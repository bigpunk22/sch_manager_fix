/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePlatform } from '../store';
import { PermissionGuard } from '../permissions';

// Import subpages modularly to guarantee scalability and avoid token constraints
import SetupOverview from './school-setup/pages/SetupOverview';
import IdentityConfig from './school-setup/pages/IdentityConfig';
import AcademicYearsConfig from './school-setup/pages/AcademicYearsConfig';
import AcademicPeriodsConfig from './school-setup/pages/AcademicPeriodsConfig';
import AssessmentConfig from './school-setup/pages/AssessmentConfig';
import GradingConfig from './school-setup/pages/GradingConfig';
import RolesPermissionsConfig from './school-setup/pages/RolesPermissionsConfig';

import * as Lucide from 'lucide-react';

type TabId = 'overview' | 'identity' | 'years' | 'periods' | 'assessment' | 'grading' | 'roles';

export default function SchoolSetup() {
  const { activeTenant } = usePlatform();
  const location = useLocation();
  const navigate = useNavigate();

  // Parse path to figure out the active tab (fallback to overview)
  const getActiveTab = (): TabId => {
    const path = location.pathname;
    if (path.includes('/school-setup/overview')) return 'overview';
    if (path.includes('/school-setup/identity')) return 'identity';
    if (path.includes('/school-setup/years')) return 'years';
    if (path.includes('/school-setup/periods')) return 'periods';
    if (path.includes('/school-setup/assessment')) return 'assessment';
    if (path.includes('/school-setup/grading')) return 'grading';
    if (path.includes('/school-setup/roles')) return 'roles';
    return 'overview';
  };

  const activeTab = getActiveTab();

  const handleTabChange = (tab: string) => {
    navigate(`/school-setup/${tab}`);
  };

  return (
    <div className="space-y-6" id="school_setup_workspace">
      
      {/* SaaS Context Alert Header */}
      <div className="border border-slate-200 bg-white px-6 py-4.5 rounded-xl shadow-xs flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">System Setup & Structural Configuration Node</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Operating Node Basis: <strong className="text-slate-700 font-semibold">{activeTenant.name}</strong>.
          </p>
        </div>
        <div className="text-[10px] font-mono text-slate-400 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg select-none font-bold">
          Tenant: {activeTenant.id} (Tier: {activeTenant.tier.toUpperCase()})
        </div>
      </div>

      {/* Main Multi-Tab workspace layout */}
      <div className="w-full">
        {/* Configurations workspace content gate */}
        <PermissionGuard
          permission="school.view"
          fallback={
            <div className="p-12 border border-rose-200 bg-rose-50 text-rose-800 rounded-xl text-center font-bold">
              <Lucide.ShieldAlert className="w-8 h-8 text-rose-500 mx-auto mb-3" />
              <span>Permission "school.view" is required to access the setup configurations space.</span>
            </div>
          }
        >
          {activeTab === 'overview' && <SetupOverview onTabChange={handleTabChange} />}
          {activeTab === 'identity' && <IdentityConfig />}
          {activeTab === 'years' && <AcademicYearsConfig />}
          {activeTab === 'periods' && <AcademicPeriodsConfig />}
          {activeTab === 'assessment' && <AssessmentConfig />}
          {activeTab === 'grading' && <GradingConfig />}
          {activeTab === 'roles' && <RolesPermissionsConfig />}
        </PermissionGuard>
      </div>

    </div>
  );
}
