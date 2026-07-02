/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { setupService } from '../services/setupService';
import { AssessmentComponent } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

export default function AssessmentConfig() {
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

  const { data: assessments, isLoading } = setupService.useAssessments(selectedYearId);
  const updateAssessmentsMutation = setupService.useUpdateAssessments(selectedYearId);

  // Local state for editing components
  const [localComponents, setLocalComponents] = useState<AssessmentComponent[]>([]);
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });
  const [editWarning, setEditWarning] = useState('');

  useEffect(() => {
    if (assessments) {
      setLocalComponents(assessments);
    }
  }, [assessments]);

  useEffect(() => {
    const isTargetActive = years?.find((y) => y.id === selectedYearId)?.status === 'active';
    if (isTargetActive) {
      setEditWarning('You are modifying assessment weight templates for the active year. Errors could instantly alter overall student grade calculations.');
    } else {
      setEditWarning('');
    }
  }, [selectedYearId, years]);

  const handleAddField = () => {
    const newComp: AssessmentComponent = {
      id: `as-new-${Date.now()}`,
      academicYearId: selectedYearId,
      name: 'New Contribution Block',
      weight: 10,
    };
    setLocalComponents([...localComponents, newComp]);
  };

  const handleRemoveField = (id: string) => {
    setLocalComponents(localComponents.filter((a) => a.id !== id));
  };

  const handleFieldChange = (id: string, field: keyof AssessmentComponent, value: any) => {
    setLocalComponents(
      localComponents.map((a) => {
        if (a.id === id) {
          const val = field === 'weight' ? parseInt(value) || 0 : value;
          return { ...a, [field]: val };
        }
        return a;
      })
    );
  };

  const totalWeight = localComponents.reduce((sum, item) => sum + item.weight, 0);

  const handleSaveAssessments = () => {
    if (totalWeight !== 100) {
      setFeedback({
        text: `Compliance Error: Total weight parameters must sum up to exactly 100%. Current layout sum is ${totalWeight}%.`,
        type: 'error',
      });
      return;
    }

    updateAssessmentsMutation.mutate(localComponents, {
      onSuccess: () => {
        setFeedback({
          text: 'Institutional assessment contribution weights successfully updated and authorized.',
          type: 'success',
        });
        setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
      },
      onError: (err) => {
        setFeedback({ text: err.message, type: 'error' });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Parsing institutional assessment criteria...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="assessment_config_pane">
      
      {/* Toast Feedback notifications */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="assessment_toast"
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
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-start gap-2.5 text-xs animate-fade-in animate-pulse">
          <Lucide.AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold block">Production Weight Ledger Alert</strong>
            <span className="text-[11px] text-slate-600 mt-1 block">{editWarning}</span>
          </div>
        </div>
      )}

      <div className="border border-slate-200 bg-white p-6 rounded-xl shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Weighing Scale Breakdown
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Select an Academic Year to dictate total mark percentage allocations (must sum to 100%).
            </p>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
              Academic Year selected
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

        {/* Weights Form Fields mapping */}
        <div className="space-y-4">
          {localComponents.length === 0 ? (
            <div className="text-center p-8 border-2 border-dashed border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500 font-mono">No components mapped to this Year Anchor.</p>
              <button
                onClick={handleAddField}
                className="mt-3 px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-lg cursor-pointer transition-colors"
              >
                + Define Initial Component
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {localComponents.map((a) => (
                <div
                  key={a.id}
                  className="p-4 bg-slate-50/50 rounded-xl border border-slate-200/90 flex flex-col sm:flex-row items-center gap-4 animate-fade-in"
                >
                  <div className="flex-1 w-full">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Assessment Component name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Midterm, Pop Quiz, Final Exam"
                      value={a.name}
                      onChange={(e) => handleFieldChange(a.id, 'name', e.target.value)}
                      className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-medium"
                      required
                    />
                  </div>

                  <div className="w-full sm:w-[150px] shrink-0">
                    <label className="block text-[9px] uppercase font-bold text-slate-400">
                      Weight Percentage (%)
                    </label>
                    <div className="relative mt-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={a.weight}
                        onChange={(e) => handleFieldChange(a.id, 'weight', e.target.value)}
                        className="w-full border border-slate-200 rounded-lg pl-3 pr-8 py-1.5 text-xs text-slate-800 focus:outline-indigo-500 bg-white font-mono font-bold"
                        required
                      />
                      <span className="absolute right-3.5 top-2 text-[10px] font-mono font-bold text-slate-400">%</span>
                    </div>
                  </div>

                  {/* Field Delete handler */}
                  <button
                    onClick={() => handleRemoveField(a.id)}
                    className="p-1.5 hover:bg-rose-50 border border-slate-200 hover:border-rose-100/70 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer self-end sm:self-auto mt-2 sm:mt-0"
                    title="Remove component"
                  >
                    <Lucide.Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Aggregation visual check panel */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-6">
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-full ${totalWeight === 100 ? 'bg-emerald-500' : 'bg-amber-500'} text-white`}>
                    {totalWeight === 100 ? <Lucide.Check className="w-4 h-4" /> : <Lucide.AlertCircle className="w-4 h-4" />}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-700">Combined Weight Total:</span>
                    <p className={`text-[11px] font-semibold mt-0.5 ${totalWeight === 100 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {totalWeight}% (Must equal exactly 100% to save ledger)
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-44 h-2 bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${totalWeight === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, Math.max(0, totalWeight))}%` }}
                  ></div>
                </div>
              </div>

              {/* Options & Guard Block */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 pt-5 mt-5 gap-3">
                <button
                  onClick={handleAddField}
                  className="px-3.5 py-1.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-lg transition-colors cursor-pointer select-none"
                >
                  + Add Calculation block
                </button>

                <PermissionGuard
                  permission="school.edit"
                  fallback={
                    <div className="text-[10px] font-mono text-rose-500 flex items-center gap-1 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg font-bold">
                      <Lucide.Lock className="w-3.5 h-3.5" />
                      <span>Permission school.edit required to change assessment weighs.</span>
                    </div>
                  }
                >
                  <button
                    onClick={handleSaveAssessments}
                    disabled={updateAssessmentsMutation.isPending}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer select-none"
                  >
                    {updateAssessmentsMutation.isPending ? 'Syncing Schema...' : 'Save Weighs Standard'}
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
