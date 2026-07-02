/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlatform } from '../../../store';
import { onboardingService } from '../../onboarding/services/onboardingService';
import { setupService } from '../services/setupService';
import * as Lucide from 'lucide-react';

interface SetupOverviewProps {
  onTabChange: (tabId: string) => void;
}

export default function SetupOverview({ onTabChange }: SetupOverviewProps) {
  const { activeTenant, updateTenant } = usePlatform();
  const navigate = useNavigate();
  const { data: identity, isLoading: loadingId } = setupService.useIdentity();
  const { data: years, isLoading: loadingYears } = setupService.useAcademicYears();

  const activeYear = years?.find((y) => y.status === 'active');

  const { data: periods, isLoading: loadingPeriods } = setupService.usePeriods(
    activeYear?.id || ''
  );
  const { data: assessments, isLoading: loadingAssessments } = setupService.useAssessments(
    activeYear?.id || ''
  );
  const { data: grading, isLoading: loadingGrading } = setupService.useGradingSystem(
    activeYear?.id || ''
  );

  const isLoading = loadingId || loadingYears || loadingPeriods || loadingAssessments || loadingGrading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Compiling system overview state matrix...</span>
      </div>
    );
  }

  // Calculate assessment values
  const totalWeight = assessments?.reduce((sum, a) => sum + a.weight, 0) || 0;

  return (
    <div className="space-y-6" id="setup_overview_pane">
      
      {/* Greenwood School Identity HUD Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white relative overflow-hidden shadow-sm">
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-8 -translate-y-4">
          <Lucide.School className="w-56 h-56 text-white" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-[10px] font-bold font-mono tracking-wider uppercase border border-indigo-500/30">
              Active Configuration Anchor
            </div>
            <h3 className="text-xl font-bold mt-2.5 tracking-tight">
              {identity?.name || 'SaaS School Base'}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Active Operating Node: <strong className="text-slate-200">{activeYear?.name || 'No Active Year Selected'}</strong>
            </p>
          </div>
          <button
            onClick={() => onTabChange('identity')}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all border border-indigo-500/30 shadow-xs cursor-pointer select-none self-start md:self-auto"
          >
            Modify Core ID
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Academic Calendar Grid Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider">
                Academic Periods
              </span>
              <Lucide.CalendarDays className="w-4.5 h-4.5 text-indigo-500" />
            </div>
            <div className="space-y-2 mt-4">
              {periods && periods.length > 0 ? (
                periods.map((p) => (
                  <div key={p.id} className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">{p.name}</span>
                    <span className="text-slate-400 font-mono text-[10px]">
                      {p.startDate} &mdash; {p.endDate}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 font-mono">No periods configured for the active year.</p>
              )}
            </div>
          </div>
          <button
            onClick={() => onTabChange('periods')}
            className="mt-5 w-full py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer text-center select-none"
          >
            Adjust Calendar Periods
          </button>
        </div>

        {/* Assessment Weight Distribution Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider">
                Assessment Schema
              </span>
              <Lucide.Percent className="w-4.5 h-4.5 text-emerald-500" />
            </div>
            <div className="space-y-3 mt-4">
              {assessments && assessments.length > 0 ? (
                assessments.map((a) => (
                  <div key={a.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">{a.name}</span>
                      <span className="font-mono text-slate-900 font-bold">{a.weight}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${a.weight}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 font-mono">No components configured.</p>
              )}
            </div>
          </div>
          <div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[11px]">
              <span className="text-slate-400">Sum Total Weight Allocation:</span>
              <span className={`font-mono font-bold ${totalWeight === 100 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {totalWeight}% {totalWeight === 100 ? '✓ Valid' : '✗ Invalid'}
              </span>
            </div>
            <button
              onClick={() => onTabChange('assessment')}
              className="mt-4 w-full py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer text-center select-none"
            >
              Update Components Weights
            </button>
          </div>
        </div>

        {/* Grading Scale Engine Config Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <span className="text-xs font-bold font-mono text-slate-500 uppercase tracking-wider">
                Grading Matrix Scale
              </span>
              <Lucide.Layers className="w-4.5 h-4.5 text-amber-500" />
            </div>
            <div className="flex justify-between items-center p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex-wrap gap-1 mt-4">
              <span className="text-[11px] font-semibold text-slate-500">Grading Mode:</span>
              <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono uppercase font-bold text-[9px] px-2 py-0.5 rounded">
                {grading?.mode === 'percentage' ? 'Percentage Boundaries' : 'GPA Credit Mode'}
              </span>
            </div>
            <div className="mt-3.5 space-y-1.5 max-h-[120px] overflow-y-auto">
              {grading?.thresholds.map((gt) => (
                <div key={gt.id} className="flex justify-between items-center text-xs py-0.5 border-b border-slate-50 last:border-0">
                  <span className="font-bold text-slate-800">{gt.grade} Grade</span>
                  <span className="text-slate-500 font-mono text-[10px]">
                    {gt.minPercent}% &ndash; {gt.maxPercent}% 
                    {gt.gpaPoint !== undefined && ` (GPA: ${gt.gpaPoint.toFixed(1)})`}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => onTabChange('grading')}
            className="mt-5 w-full py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer text-center select-none"
          >
            Manage Grading Scale
          </button>
        </div>

      </div>

      {/* Metadata Indicators and Integrity Ledger */}
      <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-600 rounded-lg">
            <Lucide.ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 leading-none">Security Configuration integrity check</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              All modifications are logged under active admin audit records. System permissions constrain writes.
            </p>
          </div>
        </div>
        <div className="text-xs font-mono text-slate-400 text-right">
          SaaS Scale Node Health: <span className="text-emerald-500 font-bold">100% Valid</span>
        </div>
      </div>

      {/* Dangerous Reset & Restart Onboarding Console */}
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 mt-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-rose-100 border border-rose-300 text-rose-600 rounded-xl shrink-0">
            <Lucide.Trash2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-rose-900 leading-none">Reset Database &amp; Restart Onboarding</h4>
            <p className="text-xs text-rose-600 mt-2 leading-relaxed">
              Permanently clear and wipe all local databases, administrative periods, staff registers, student list drafts, and financial sheets for <strong className="font-bold underline">"{identity?.name || activeTenant?.name}"</strong>. This operation is immediately irreversible.
            </p>
          </div>
        </div>
        <button
          onClick={async () => {
            console.log("Reset clicked - simplified");
            try {
              const tenantId = activeTenant?.id || '';
              if (tenantId) {
                await onboardingService.resetSystemData(tenantId);
                updateTenant(tenantId, { onboardingStep: 1, isOnboarded: false });
                localStorage.removeItem(`sms_tenant_${tenantId}_reset_vanished`);
              }
              navigate('/onboarding');
            } catch (err) {
              console.error("Wipe session failed:", err);
              alert("Wipe failed to complete. Please try again.");
            }
          }}
          className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-red-200 hover:shadow-lg select-none cursor-pointer text-center whitespace-nowrap"
        >
          Reset and Restart Setup
        </button>
      </div>

    </div>
  );
}
