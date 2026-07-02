/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { setupService } from '../../school-setup/services/setupService';
import * as Lucide from 'lucide-react';

interface AssessmentsTabProps {
  academicYearId: string;
}

export default function AssessmentsTab({ academicYearId }: AssessmentsTabProps) {
  const { data: assessments, isLoading } = setupService.useAssessments(academicYearId);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-505 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-650 mb-2" />
        <span>Syncing assessment weight matrices...</span>
      </div>
    );
  }

  const activeWeights = assessments || [];
  const totalWeight = activeWeights.reduce((sum, item) => sum + item.weight, 0);

  return (
    <div className="space-y-6" id="assessments_view">
      
      {/* Overview identity banner */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
          Evaluation Components & Weight Allocations
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Active evaluation breakdown schemas. Ensures that cumulative grade calculations follow the verified configuration setup.
        </p>
      </div>

      {/* Grid of weights */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {activeWeights.length === 0 ? (
          <div className="col-span-full border-2 border-dashed border-slate-100 p-8 rounded-xl text-center">
            <Lucide.Sliders className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-400 font-mono">No evaluation schemes set for this year. Sync in Settings.</p>
          </div>
        ) : (
          activeWeights.map((weight) => (
            <div
              key={weight.id}
              className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-1">
                <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-mediun px-2 py-0.5 rounded text-[10px] uppercase font-mono">
                  Active Component Map
                </span>
                <h4 className="text-sm font-extrabold text-slate-800 font-sans mt-2">{weight.name}</h4>
                <span className="text-[10px] text-slate-400 font-mono block">Code Reference: {weight.id}</span>
              </div>

              <div className="border-t border-slate-100 pt-3 flex items-baseline gap-1">
                <strong className="text-2xl font-black text-slate-900 tracking-tight">{weight.weight}%</strong>
                <span className="text-[10px] text-slate-500 font-semibold uppercase font-mono">Weight contribution</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Aggregate review footer */}
      <div className="p-5 bg-indigo-900 text-white rounded-xl shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Lucide.Info className="w-5 h-5 text-indigo-305 shrink-0" />
          <div>
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-indigo-200">System Integrity Sum Status</h4>
            <p className="text-[11px] text-indigo-100 font-semibold mt-0.5">
              Accumulative components weight must register exactly 100.00% to protect grade ledger validity.
            </p>
          </div>
        </div>

        <div className="bg-indigo-950 px-4 py-2 border border-indigo-800 rounded-lg text-right font-mono">
          <span className="text-[9px] uppercase font-bold text-indigo-400 block tracking-wider">Active Cumulative Weight</span>
          <strong className="text-base font-black text-indigo-400 block">{totalWeight}.00%</strong>
        </div>
      </div>

    </div>
  );
}
