/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { setupService } from '../../school-setup/services/setupService';
import * as Lucide from 'lucide-react';

interface GradingTabProps {
  academicYearId: string;
}

export default function GradingTab({ academicYearId }: GradingTabProps) {
  const { data: gradingSystem, isLoading } = setupService.useGradingSystem(academicYearId);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-650" />
        <span>Synthesizing system grade thresholds...</span>
      </div>
    );
  }

  const thresholds = gradingSystem?.thresholds || [];

  return (
    <div className="space-y-6" id="grading_audit_workspace">
      
      {/* Banner info */}
      <div className="border border-slate-205 bg-white p-5 rounded-xl shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
          Grading System & Ranges Definition
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Displays letter grade thresholds and gpa mapping values. Protects downstream report compiles.
        </p>
      </div>

      {/* Grid range cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {thresholds.length === 0 ? (
          <div className="col-span-full border border-dashed border-slate-150 p-8 rounded-xl text-center">
            <Lucide.Percent className="w-8 h-8 text-slate-300 mx-auto mb-2 font-black" />
            <p className="text-xs text-slate-400 font-mono">No grade thresholds registered for this period. Sync in Settings.</p>
          </div>
        ) : (
          [...thresholds]
            .sort((a, b) => b.minPercent - a.minPercent)
            .map((t) => (
              <div
                key={t.id}
                className="border border-slate-200 bg-white p-5 rounded-col xl shadow-xs rounded-xl flex flex-col justify-between gap-4"
              >
                <div className="flex justify-between items-start">
                  <span className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-black font-mono shadow-2xs border ${
                    t.grade === 'A'
                      ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                      : t.grade === 'B'
                      ? 'bg-emerald-50/20 border-emerald-150 text-emerald-600'
                      : t.grade === 'C'
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : t.grade === 'D'
                      ? 'bg-orange-50 border-orange-200 text-orange-700'
                      : 'bg-rose-50 border-rose-201 text-rose-700'
                  }`}>
                    {t.grade}
                  </span>

                  {t.gpaPoint !== undefined && (
                    <div className="text-right">
                      <span className="block text-[8px] uppercase font-bold text-slate-400 font-mono leading-tight">GPA Equivalent</span>
                      <strong className="text-xs font-black text-slate-705 font-mono leading-tight">{t.gpaPoint.toFixed(1)} Pts</strong>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <span className="block text-[8px] uppercase font-bold text-slate-400 font-mono leading-snug">Range Threshold</span>
                  <strong className="text-xs font-bold text-slate-700 font-mono mt-0.5 block leading-none">
                    {t.minPercent}% &mdash; {t.maxPercent}%
                  </strong>
                </div>
              </div>
            ))
        )}
      </div>

    </div>
  );
}
