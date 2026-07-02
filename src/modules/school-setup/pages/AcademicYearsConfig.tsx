/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { setupService } from '../services/setupService';
import { AcademicYear, AcademicYearStatus } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

export default function AcademicYearsConfig() {
  const { data: years, isLoading } = setupService.useAcademicYears();
  const createYearMutation = setupService.useCreateAcademicYear();
  const updateStatusMutation = setupService.useUpdateAcademicYearStatus();

  const [newName, setNewName] = useState('');
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [newStatus, setNewStatus] = useState<AcademicYearStatus>('planned');

  const [feedbackMsg, setFeedbackMsg] = useState({ text: '', type: 'success' });
  const [warningMsg, setWarningMsg] = useState('');

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Synchronizing Academic Year nodes...</span>
      </div>
    );
  }

  const handleCreateYear = (e: React.FormEvent) => {
    e.preventDefault();

    if (new Date(newStartDate) >= new Date(newEndDate)) {
      setFeedbackMsg({
        text: 'Invalid Calendar Dates: Start date must precede the end date.',
        type: 'error',
      });
      return;
    }

    // Check if we are setting this active, warn if there is already an active year
    const activeYearExist = years?.some((y) => y.status === 'active');
    if (newStatus === 'active' && activeYearExist) {
      setWarningMsg('Creating an Active Year will automatically Archive current active calendar year operations.');
    }

    const payload = {
      name: newName,
      startDate: newStartDate,
      endDate: newEndDate,
      status: newStatus,
    };

    createYearMutation.mutate(payload, {
      onSuccess: () => {
        setNewName('');
        setNewStartDate('');
        setNewEndDate('');
        setNewStatus('planned');
        setWarningMsg('');
        setFeedbackMsg({
          text: 'Academic year successfully provisioned and committed to the system matrix state.',
          type: 'success',
        });
        setTimeout(() => setFeedbackMsg({ text: '', type: 'success' }), 4500);
      },
      onError: (err) => {
        setFeedbackMsg({ text: err.message, type: 'error' });
      },
    });
  };

  const handleStatusChange = (id: string, currentStatus: AcademicYearStatus, targetStatus: AcademicYearStatus) => {
    if (currentStatus === 'active' && targetStatus !== 'active') {
      const confirmDeactivate = window.confirm(
        'Warning: Archiving or planning the active academic year will restrict student grading and schedule updates. Proceed anyway?'
      );
      if (!confirmDeactivate) return;
    }

    updateStatusMutation.mutate(
      { id, status: targetStatus },
      {
        onSuccess: () => {
          setFeedbackMsg({
            text: `Academic year status successfully transitioned to [${targetStatus.toUpperCase()}].`,
            type: 'success',
          });
          setTimeout(() => setFeedbackMsg({ text: '', type: 'success' }), 4500);
        },
      }
    );
  };

  return (
    <div className="space-y-6" id="academic_years_pane">
      
      {/* Toast Feedback notifications replacing window alerts */}
      {feedbackMsg.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="years_toast"
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                feedbackMsg.type === 'success' ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'
              }`}
            ></span>
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg({ text: '', type: 'success' })}
            className="text-slate-500 hover:text-slate-700 font-bold ml-4"
          >
            Close
          </button>
        </div>
      )}

      {warningMsg && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center gap-2 text-xs">
          <Lucide.AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>{warningMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Years List Table */}
        <div className="border border-slate-200 bg-white p-6 rounded-xl lg:col-span-2 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider pb-3 border-b border-slate-100">
            Registered Academic Years Matrix
          </h3>
          <p className="text-xs text-slate-500 mt-2">
            Historical ledger of educational periods. Notice that structural deletion is disabled to guarantee ledger consistency.
          </p>

          <div className="mt-6 space-y-3.5">
            {years?.map((ay) => (
              <div
                key={ay.id}
                className={`p-4 border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                  ay.status === 'active'
                    ? 'border-indigo-200 bg-indigo-50/20'
                    : 'border-slate-100 bg-slate-50/50 hover:bg-white hover:border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-sm font-bold text-slate-900">{ay.name}</h4>
                    <span
                      className={`text-[9px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                        ay.status === 'active'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : ay.status === 'archived'
                          ? 'bg-slate-100 border-slate-200 text-slate-500'
                          : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      }`}
                    >
                      {ay.status}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500 mt-1">
                    Boundaries: {ay.startDate} &mdash; {ay.endDate}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <PermissionGuard permission="school.edit">
                    {ay.status !== 'active' && (
                      <button
                        onClick={() => handleStatusChange(ay.id, ay.status, 'active')}
                        className="px-2.5 py-1.5 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Set Active
                      </button>
                    )}
                    {ay.status === 'active' && (
                      <button
                        onClick={() => handleStatusChange(ay.id, ay.status, 'archived')}
                        className="px-2.5 py-1.5 text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Archive Year
                      </button>
                    )}
                    {ay.status === 'planned' && (
                      <button
                        onClick={() => handleStatusChange(ay.id, ay.status, 'archived')}
                        className="px-2.5 py-1.5 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold rounded-lg transition-colors cursor-pointer border border-slate-200"
                      >
                        Archive
                      </button>
                    )}
                    {ay.status === 'archived' && (
                      <button
                        onClick={() => handleStatusChange(ay.id, ay.status, 'planned')}
                        className="px-2.5 py-1.5 text-[10px] bg-white hover:bg-slate-50 text-slate-600 font-semibold rounded-lg transition-colors cursor-pointer border border-slate-200"
                      >
                        Set Planned
                      </button>
                    )}
                  </PermissionGuard>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Create Year Box */}
        <div className="border border-slate-200 bg-white p-6 rounded-xl shadow-xs self-start">
          <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider pb-3 border-b border-slate-100">
            Provision New Year
          </h3>
          <p className="text-xs text-slate-500 mt-2">
            Configure boundaries of a future educational term node. Override check is fully compliant.
          </p>

          <form onSubmit={handleCreateYear} className="mt-5 space-y-4">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Year Name Descriptor
              </label>
              <input
                type="text"
                placeholder="e.g. Academic Year 2027-2028"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Calendar Start Bound
              </label>
              <input
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
                className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Calendar End Bound
              </label>
              <input
                type="date"
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Initial Deployment Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as AcademicYearStatus)}
                className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
              >
                <option value="planned">Planned (Development)</option>
                <option value="active">Active (Production Launch)</option>
              </select>
            </div>

            <PermissionGuard
              permission="school.edit"
              fallback={
                <div className="p-3 bg-slate-50 text-slate-400 rounded-lg text-center font-mono text-[10px] font-bold border border-slate-100">
                  Write Permission Restricted
                </div>
              }
            >
              <button
                type="submit"
                disabled={createYearMutation.isPending}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer"
              >
                {createYearMutation.isPending ? 'Provisioning Ledger...' : 'Commit Academic Year'}
              </button>
            </PermissionGuard>
          </form>
        </div>

      </div>

    </div>
  );
}
