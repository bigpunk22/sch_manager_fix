/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { setupService } from '../services/setupService';
import { AcademicPeriod } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

export default function AcademicPeriodsConfig() {
  const { data: years } = setupService.useAcademicYears();
  const [selectedYearId, setSelectedYearId] = useState('');

  const activeYear = years?.find((y) => y.status === 'active');

  useEffect(() => {
    if (activeYear && !selectedYearId) {
      setSelectedYearId(activeYear.id);
    } else if (years && years.length > 0 && !selectedYearId) {
      setSelectedYearId(years[0].id);
    }
  }, [years, activeYear, selectedYearId]);

  const { data: periods, isLoading } = setupService.usePeriods(selectedYearId);
  const updatePeriodsMutation = setupService.useUpdatePeriods(selectedYearId);

  // Local state for editing or creating periods
  const [localPeriods, setLocalPeriods] = useState<AcademicPeriod[]>([]);
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });
  const [editWarning, setEditWarning] = useState('');

  useEffect(() => {
    if (periods) {
      setLocalPeriods(periods);
    }
  }, [periods]);

  useEffect(() => {
    const isTargetActive = years?.find((y) => y.id === selectedYearId)?.status === 'active';
    if (isTargetActive) {
      setEditWarning('You are editing data for the active academic year. Overlaps could affect active timetables, records, and student grades.');
    } else {
      setEditWarning('');
    }
  }, [selectedYearId, years]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Parsing Academic Period boundaries...</span>
      </div>
    );
  }

  const handleAddField = () => {
    const defaultStart = '2025-09-01';
    const defaultEnd = '2025-12-15';
    const newPeriod: AcademicPeriod = {
      id: `p-new-${Date.now()}`,
      academicYearId: selectedYearId,
      name: `Term ${localPeriods.length + 1}`,
      startDate: defaultStart,
      endDate: defaultEnd,
      sortOrder: localPeriods.length + 1,
    };
    setLocalPeriods([...localPeriods, newPeriod]);
  };

  const handleRemoveField = (id: string) => {
    setLocalPeriods(localPeriods.filter((p) => p.id !== id));
  };

  const handleFieldChange = (id: string, field: keyof AcademicPeriod, value: any) => {
    setLocalPeriods(
      localPeriods.map((p) => {
        if (p.id === id) {
          return { ...p, [field]: value };
        }
        return p;
      })
    );
  };

  const handleSavePeriods = () => {
    // Sort before saving
    const sorted = [...localPeriods].sort((a, b) => a.sortOrder - b.sortOrder);

    // Frontend pre-check date ranges
    for (const p of sorted) {
      if (new Date(p.startDate) >= new Date(p.endDate)) {
        setFeedback({
          text: `Invalid boundaries inside "${p.name}": Start date must precede the end date.`,
          type: 'error',
        });
        return;
      }
    }

    updatePeriodsMutation.mutate(sorted, {
      onSuccess: () => {
        setFeedback({
          text: 'Academic calendar periods successfully synchronized, validated, and updated.',
          type: 'success',
        });
        setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
      },
      onError: (err) => {
        setFeedback({ text: err.message, type: 'error' });
      },
    });
  };

  return (
    <div className="space-y-6" id="academic_periods_pane">
      
      {/* Dynamic Feedback Display */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="periods_toast"
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                feedback.type === 'success' ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'
              }`}
            ></span>
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback({ text: '', type: 'success' })}
            className="text-slate-500 hover:text-slate-700 font-bold ml-4"
          >
            Close
          </button>
        </div>
      )}

      {editWarning && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-start gap-2.5 text-xs animate-fade-in">
          <Lucide.AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold block">Production Integrity Alert</strong>
            <span className="text-[11px] text-slate-600 mt-1 block">{editWarning}</span>
          </div>
        </div>
      )}

      <div className="border border-slate-200 bg-white p-6 rounded-xl shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Academic Calendar Divisions
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Select an academic year anchor to map discrete, non-overlapping terms or semesters.
            </p>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
              Academic Year Selected
            </label>
            <select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="mt-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-semibold bg-slate-50"
            >
              {years?.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name} {y.status === 'active' ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic Period Fields Mapping */}
        <div className="space-y-4">
          {localPeriods.length === 0 ? (
            <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500 font-mono">No period divisions registered for this anchor node.</p>
              <button
                onClick={handleAddField}
                className="mt-3 px-3 py-1.5 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-lg cursor-pointer transition-colors"
              >
                + Initialize First Period
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {localPeriods.map((p, idx) => (
                <div
                  key={p.id}
                  className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/90 flex flex-col md:flex-row items-center gap-4 animate-fade-in"
                >
                  {/* Order sequence handle */}
                  <div className="w-8 h-8 rounded-full bg-slate-200/70 border border-slate-300 flex items-center justify-center font-mono text-[11px] font-bold text-slate-600 shrink-0 select-none">
                    {idx + 1}
                  </div>

                  {/* Period Designation / Name */}
                  <div className="flex-1 min-w-[150px] w-full">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Period Designation / Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Winter Term / Autumn Term"
                      value={p.name}
                      onChange={(e) => handleFieldChange(p.id, 'name', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-medium"
                      required
                    />
                  </div>

                  {/* Start Date */}
                  <div className="w-full md:w-[160px]">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Calendar Start Gate
                    </label>
                    <input
                      type="date"
                      value={p.startDate}
                      onChange={(e) => handleFieldChange(p.id, 'startDate', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono"
                      required
                    />
                  </div>

                  {/* End Date */}
                  <div className="w-full md:w-[160px]">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Calendar End Gate
                    </label>
                    <input
                      type="date"
                      value={p.endDate}
                      onChange={(e) => handleFieldChange(p.id, 'endDate', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono"
                      required
                    />
                  </div>

                  {/* Sort Sequence Code */}
                  <div className="w-full md:w-[90px]">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={p.sortOrder}
                      onChange={(e) => handleFieldChange(p.id, 'sortOrder', parseInt(e.target.value) || 0)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono"
                      required
                    />
                  </div>

                  {/* Field Delete handler (NO db delete until saved!) */}
                  <button
                    onClick={() => handleRemoveField(p.id)}
                    className="p-1.5 hover:bg-rose-50 border border-slate-200 hover:border-rose-100/70 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer self-end md:self-auto mt-2 md:mt-0"
                    title="Remove division"
                  >
                    <Lucide.Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Action boundaries */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-5 mt-5 gap-3">
                <button
                  onClick={handleAddField}
                  className="px-3.5 py-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-lg transition-colors cursor-pointer select-none"
                >
                  + Add Next Term Division
                </button>

                <PermissionGuard
                  permission="school.edit"
                  fallback={
                    <div className="text-[10px] font-mono text-rose-500 flex items-center gap-1 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg font-bold">
                      <Lucide.Lock className="w-3.5 h-3.5" />
                      <span>Permission school.edit required to change period boundaries.</span>
                    </div>
                  }
                >
                  <button
                    onClick={handleSavePeriods}
                    disabled={updatePeriodsMutation.isPending}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer select-none"
                  >
                    {updatePeriodsMutation.isPending ? 'Synchronizing Divisions...' : 'Save Calendar Matrix'}
                  </button>
                </PermissionGuard>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
