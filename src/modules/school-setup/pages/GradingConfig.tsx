/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { setupService } from '../services/setupService';
import { GradingMode, GradeThreshold } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

export default function GradingConfig() {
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

  const { data: grading, isLoading } = setupService.useGradingSystem(selectedYearId);
  const updateGradingMutation = setupService.useUpdateGradingSystem(selectedYearId);

  // Local state managers
  const [gradingMode, setGradingMode] = useState<GradingMode>('percentage');
  const [thresholds, setThresholds] = useState<GradeThreshold[]>([]);
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });
  const [editWarning, setEditWarning] = useState('');

  useEffect(() => {
    if (grading) {
      setGradingMode(grading.mode);
      setThresholds(grading.thresholds);
    }
  }, [grading]);

  useEffect(() => {
    const isTargetActive = years?.find((y) => y.id === selectedYearId)?.status === 'active';
    if (isTargetActive) {
      setEditWarning('You are editing grade range thresholds for the active year. Errors could affect all calculations in student report cards.');
    } else {
      setEditWarning('');
    }
  }, [selectedYearId, years]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Parsing active grading scale brackets...</span>
      </div>
    );
  }

  const handleAddField = () => {
    const newThreshold: GradeThreshold = {
      id: `g-new-${Date.now()}`,
      grade: 'New',
      minPercent: 0,
      maxPercent: 50,
      gpaPoint: 0.0,
    };
    setThresholds([...thresholds, newThreshold]);
  };

  const handleRemoveField = (id: string) => {
    setThresholds(thresholds.filter((t) => t.id !== id));
  };

  const handleFieldChange = (id: string, field: keyof GradeThreshold, value: any) => {
    setThresholds(
      thresholds.map((t) => {
        if (t.id === id) {
          const val = (field === 'minPercent' || field === 'maxPercent')
            ? parseInt(value) || 0
            : field === 'gpaPoint'
            ? parseFloat(value) || 0.0
            : value;
          return { ...t, [field]: val };
        }
        return t;
      })
    );
  };

  const handleSaveGrading = () => {
    // Sort thresholds in descending order of min percent to keep it tidy
    const sorted = [...thresholds].sort((a, b) => b.minPercent - a.minPercent);

    // Validate ranges
    for (const threshold of sorted) {
      if (threshold.minPercent > threshold.maxPercent) {
        setFeedback({
          text: `Configuration Error in "${threshold.grade}": Minimum percent (${threshold.minPercent}%) cannot exceed maximum percent (${threshold.maxPercent}%).`,
          type: 'error',
        });
        return;
      }
    }

    const payload = {
      academicYearId: selectedYearId,
      mode: gradingMode,
      thresholds: sorted,
    };

    updateGradingMutation.mutate(payload, {
      onSuccess: () => {
        setFeedback({
          text: 'Grading scale rules successfully validated and committed.',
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
    <div className="space-y-6" id="grading_config_pane">
      
      {/* Toast Feedback display */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="grading_toast"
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
          <Lucide.AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold block">Production Setup Warning</strong>
            <span className="text-[11px] text-slate-600 mt-1 block">{editWarning}</span>
          </div>
        </div>
      )}

      <div className="border border-slate-200 bg-white p-6 rounded-xl shadow-xs">
        
        {/* Dropdowns / Target selections */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Grading system Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Select academic year anchor and configure boundary brackets. Ranges must not overlap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
                Academic Year anchor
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

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
                Mark Mode
              </label>
              <select
                value={gradingMode}
                onChange={(e) => setGradingMode(e.target.value as GradingMode)}
                className="mt-1 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-semibold bg-slate-50"
              >
                <option value="percentage">Percentage Bands</option>
                <option value="gpa">GPA Rating Scale</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dynamic Brackets forms lists */}
        <div className="space-y-4">
          {thresholds.length === 0 ? (
            <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500 font-mono">No grade thresholds provisioned for this system block.</p>
              <button
                onClick={handleAddField}
                className="mt-3 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-750 font-semibold text-xs rounded-lg cursor-pointer"
              >
                + Define Grade Threshold
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {thresholds.map((t) => (
                <div
                  key={t.id}
                  className="p-4 bg-slate-50/50 border border-slate-200 rounded-xl flex flex-col md:flex-row items-center gap-4 animate-fade-in"
                >
                  {/* Grade letter input */}
                  <div className="w-full md:w-[120px]">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Grade Label
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. A, B+, F"
                      value={t.grade}
                      onChange={(e) => handleFieldChange(t.id, 'grade', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-bold"
                      required
                    />
                  </div>

                  {/* Min Percent */}
                  <div className="w-full md:flex-1">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Minimum Percentage (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={t.minPercent}
                      onChange={(e) => handleFieldChange(t.id, 'minPercent', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono font-medium"
                      required
                    />
                  </div>

                  {/* Max Percent */}
                  <div className="w-full md:flex-1">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Maximum Percentage (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={t.maxPercent}
                      onChange={(e) => handleFieldChange(t.id, 'maxPercent', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono font-medium"
                      required
                    />
                  </div>

                  {/* GPA Point Allocation */}
                  <div className="w-full md:w-[150px]">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      GPA Allocation Point (Credit)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.0"
                      max="5.0"
                      value={t.gpaPoint !== undefined ? t.gpaPoint : ''}
                      onChange={(e) => handleFieldChange(t.id, 'gpaPoint', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono font-bold"
                    />
                  </div>

                  {/* Delete Field */}
                  <button
                    onClick={() => handleRemoveField(t.id)}
                    className="p-1.5 hover:bg-rose-50 border border-slate-200 hover:border-rose-100/75 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer self-end md:self-auto mt-2 md:mt-0"
                    title="Remove threshold"
                  >
                    <Lucide.Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Control Board */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-5 mt-5 gap-3">
                <button
                  onClick={handleAddField}
                  className="px-3.5 py-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-lg transition-colors cursor-pointer select-none"
                >
                  + Add Next Grade Grade scale
                </button>

                <PermissionGuard
                  permission="school.edit"
                  fallback={
                    <div className="text-[10px] font-mono text-rose-500 flex items-center gap-1 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg font-bold">
                      <Lucide.Lock className="w-3.5 h-3.5" />
                      <span>Permission school.edit required to change grading system.</span>
                    </div>
                  }
                >
                  <button
                    onClick={handleSaveGrading}
                    disabled={updateGradingMutation.isPending}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer select-none"
                  >
                    {updateGradingMutation.isPending ? 'Validating Ranges...' : 'Commit Brackets'}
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
