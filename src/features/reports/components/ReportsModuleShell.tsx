/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolReporting } from '../hooks/useReports';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell compiling metrics matrices from postgres RPC.
 */
export function ReportsModuleShell({ schoolId }: Props): React.ReactElement {
  const { data: metrics, isLoading, isError, error, refetch } = useSchoolReporting(schoolId);

  if (isLoading) {
    return <div id="reports_loading_shell">Calculating telemetry aggregation sums from remote database data...</div>;
  }

  if (isError) {
    return (
      <div id="reports_error_shell" className="text-red-600">
        Fatal: Failed to load calculation matrix. Trace: {error?.message}
      </div>
    );
  }

  return (
    <div id="reports_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Automated Compliance Calculations</h3>
        <p className="text-xs text-slate-500 font-mono">Dynamic counts executed via stored RPC triggers</p>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs font-mono pt-2">
        <div className="border p-2 bg-white rounded">
          <span className="block text-slate-500">Enrolled Student Headcount</span>
          <span className="text-lg font-bold">{metrics?.totalStudentsRecorded ?? 0}</span>
        </div>
        <div className="border p-2 bg-white rounded">
          <span className="block text-slate-500">Captured Receipts Volume</span>
          <span className="text-lg font-bold">${metrics?.totalRevenueRecieved ?? 0}</span>
        </div>
        <div className="border p-2 bg-white rounded">
          <span className="block text-slate-500">Unsettled System Balances</span>
          <span className="text-lg font-bold">${metrics?.outstandingDebts ?? 0}</span>
        </div>
        <div className="border p-2 bg-white rounded">
          <span className="block text-slate-500">Average School Performance Index</span>
          <span className="text-lg font-bold">{metrics?.averageGradeScore ?? 0}%</span>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => refetch()}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          Force Recalculate Metrics
        </button>
      </div>
    </div>
  );
}
