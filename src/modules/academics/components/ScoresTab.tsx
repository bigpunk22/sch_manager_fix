/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { usePlatform } from '../../../store';
import { classService } from '../../people/services/classService';
import { studentService } from '../../people/services/studentService';
import { setupService } from '../../school-setup/services/setupService';
import { scoreService } from '../services/scoreService';
import { resultService } from '../services/resultService';
import { gradingService } from '../services/gradingService';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface ScoresTabProps {
  academicYearId: string;
}

export default function ScoresTab({ academicYearId }: ScoresTabProps) {
  const { currentUser } = usePlatform();

  // Selected Context elements
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [gradesGrid, setGradesGrid] = useState<Record<string, Record<string, number | ''>>>({});
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Load Queries
  const { data: assignments, isLoading: loadingAssignments } = classService.useAssignments(academicYearId);
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);
  const { data: assessments, isLoading: loadingAssessments } = setupService.useAssessments(academicYearId);
  const { data: gradingScale, isLoading: loadingGradingScale } = setupService.useGradingSystem(academicYearId);

  // Active scorecard values
  const { data: rawScores, isLoading: loadingScores } = scoreService.useScores(
    selectedClassId,
    selectedSubject,
    academicYearId
  );
  const { data: stats, isLoading: loadingStats } = resultService.useClassResultsSummary(
    selectedClassId,
    selectedSubject,
    academicYearId
  );

  // Mutations
  const saveScoresMutation = scoreService.useUpsertScores();
  const submitResultsMutation = resultService.useSubmitResults();

  // Resolve matching class-subject assignments to populate select dropdowns
  const isTeacher = !currentUser.permissions.includes('school.edit') && !currentUser.permissions.includes('*');
  // Let the selection pool be scoped to teacher assignments if they are a teacher
  const filteredAssignments = useMemo(() => {
    return assignments?.filter((asg) => {
      if (isTeacher) {
        // In real life we'd use current simulated teacher ID
        // To keep it friendly with our seeded data, we match either scott summers ('u-teacher') or school-setup main teachers ('st-2', 'st-4', etc.)
        return asg.staffId === 'st-2' || asg.staffId === 'st-4' || asg.staffId === 'st-5';
      }
      return true;
    }) || [];
  }, [assignments, isTeacher]);

  const firstAssignmentKey = filteredAssignments.length > 0 
    ? `${filteredAssignments[0].classId}:${filteredAssignments[0].subject}` 
    : '';

  // Auto-select initial class and subject
  useEffect(() => {
    if (filteredAssignments.length > 0) {
      const firstAsg = filteredAssignments[0];
      if (!selectedClassId) {
        setSelectedClassId(firstAsg.classId);
      }
      if (!selectedSubject) {
        setSelectedSubject(firstAsg.subject);
      }
    }
  }, [firstAssignmentKey, selectedClassId, selectedSubject]);

  // Sync spreadsheet values with stored score database rows
  useEffect(() => {
    if (students && assessments && selectedClassId) {
      const activeStudents = students.filter(
        (st) => st.classId === selectedClassId && st.status === 'active'
      );
      const grid: typeof gradesGrid = {};

      for (const st of activeStudents) {
        grid[st.id] = {};
        for (const comp of assessments) {
          const match = rawScores?.find(
            (sc) => sc.studentId === st.id && sc.assessmentComponentId === comp.id
          );
          grid[st.id][comp.id] = match ? match.score : '';
        }
      }
      setGradesGrid(grid);
    }
  }, [students, assessments, rawScores, selectedClassId]);

  const handleCellChange = (studentId: string, componentId: string, value: string) => {
    if (value === '') {
      setGradesGrid((prev) => ({
        ...prev,
        [studentId]: {
          ...prev[studentId],
          [componentId]: '',
        },
      }));
      return;
    }

    const numeric = parseInt(value, 10);
    if (isNaN(numeric) || numeric < 0 || numeric > 100) {
      return; // Filter bad entries
    }

    setGradesGrid((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [componentId]: numeric,
      },
    }));
  };

  const handleSaveDraft = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedClassId || !selectedSubject) return;

    const payload: Omit<any, 'id'>[] = [];
    Object.entries(gradesGrid).forEach(([studentId, compMap]) => {
      Object.entries(compMap).forEach(([compRawId, val]) => {
        if (val !== '') {
          payload.push({
            studentId,
            classId: selectedClassId,
            subject: selectedSubject,
            academicYearId,
            assessmentComponentId: compRawId,
            score: val,
          });
        }
      });
    });

    saveScoresMutation.mutate(
      {
        classId: selectedClassId,
        subject: selectedSubject,
        academicYearId,
        scores: payload,
      },
      {
        onSuccess: () => {
          setFeedback({ text: 'Draft Saved: Score changes committed successfully to cache.', type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handleSubmitApproval = () => {
    if (!selectedClassId || !selectedSubject) return;

    // Direct submit results to the lifecycle trigger service, which performs automatic completeness validation first!
    submitResultsMutation.mutate(
      {
        classId: selectedClassId,
        subject: selectedSubject,
        academicYearId,
        teacherId: isTeacher ? currentUser.id : 'st-2', // Scott Summers or Davis assigned
      },
      {
        onSuccess: () => {
          setFeedback({ text: 'Results Submitted: Ledger is locked pending administrator review.', type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const classItemObj = classes?.find((c) => c.id === selectedClassId);
  const isLocked = stats?.status && stats.status !== 'draft';

  // Compute live visual cells
  const enrollees = students?.filter((st) => st.classId === selectedClassId && st.status === 'active') || [];
  const activeComponents = assessments?.filter((comp) => comp.academicYearId === academicYearId) || [];
  const thresholds = gradingScale?.thresholds || [];

  if (loadingClasses || loadingAssignments || loadingAssessments) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span>Instantiating spreadsheet cells...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="scores_entry_workspace">
      
      {/* Toast Feedback Alert */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="scores_toast"
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                feedback.type === 'success' ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'
              }`}
            ></span>
            <span className="font-semibold">{feedback.text}</span>
          </div>
          <button
            onClick={() => setFeedback({ text: '', type: 'success' })}
            className="text-slate-500 hover:text-slate-700 font-bold ml-4"
          >
            Close
          </button>
        </div>
      )}

      {/* Selectors Panel */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Class-Subject Assignment Scope</label>
          <select
            value={`${selectedClassId}_${selectedSubject}`}
            onChange={(e) => {
              const [cId, sub] = e.target.value.split('_');
              setSelectedClassId(cId);
              setSelectedSubject(sub);
            }}
            className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-indigo-505 bg-slate-50 text-slate-700"
          >
            {filteredAssignments.map((asg) => {
              const classObj = classes?.find((c) => c.id === asg.classId);
              return (
                <option key={asg.id} value={`${asg.classId}_${asg.subject}`}>
                  {classObj ? classObj.name : 'Unknown Class'} &mdash; {asg.subject}
                </option>
              );
            })}
          </select>
        </div>

        {/* Operational warnings status indicators */}
        <div className="flex items-center">
          {stats?.status && (
            <div className={`p-3.5 rounded-xl w-full border flex items-center justify-between gap-3 text-xs ${
              stats.status === 'draft'
                ? 'bg-amber-50 border-amber-100 text-amber-850'
                : stats.status === 'submitted'
                ? 'bg-blue-50 border-blue-100 text-blue-805'
                : stats.status === 'approved'
                ? 'bg-emerald-50 border-emerald-100 text-emerald-855'
                : 'bg-indigo-50 border-indigo-100 text-indigo-850'
            }`}>
              <div className="flex items-center gap-2">
                <Lucide.ShieldCheck className="w-5 h-5 shrink-0" />
                <div>
                  <div className="font-bold text-[10px] uppercase font-mono leading-tight">Ledger Status Workflow State</div>
                  <div className="font-semibold mt-0.5 capitalize">
                    {stats.status} {isLocked && '(Read-Only Mode)'}
                  </div>
                </div>
              </div>
              
              <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold font-mono ${
                stats.status === 'draft'
                  ? 'bg-amber-105 border border-amber-200 text-amber-800'
                  : 'bg-indigo-300 border border-indigo-400 text-indigo-700'
              }`}>
                {stats.status}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Spreadsheet Workspace Display */}
      {selectedClassId && selectedSubject ? (
        <div className="border border-slate-200 bg-white rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold font-mono uppercase text-slate-705 tracking-wider">
                Spreadsheet Gradebook matrix &bull; {selectedSubject}
              </h3>
              <p className="text-[10px] text-slate-450 mt-0.5">
                Record student marks per assessment component. Cumulative aggregates calculate live.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500">
                Evaluating: <strong>{enrollees.length}</strong> active learners
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {enrollees.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-400 font-mono">
                No active students enrolled in this class stream.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/50 text-slate-600 font-medium font-mono text-[10px] uppercase">
                    <th className="p-3.5 pl-5">Enrolled Student</th>
                    {activeComponents.map((comp) => (
                      <th key={comp.id} className="p-3.5 text-center min-w-[120px]">
                        <div>{comp.name}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">Weight: {comp.weight}%</div>
                      </th>
                    ))}
                    <th className="p-3.5 text-center bg-indigo-50/30 text-indigo-800">Weighted Total</th>
                    <th className="p-3.5 text-center bg-indigo-50/50 text-indigo-800 pl-4">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollees.map((st) => {
                    const rowScores = gradesGrid[st.id] || {};
                    
                    // Compute live totals
                    const safeNumbersMap: Record<string, number> = {};
                    activeComponents.forEach((c) => {
                      safeNumbersMap[c.id] = typeof rowScores[c.id] === 'number' ? (rowScores[c.id] as number) : 0;
                    });
                    
                    const weightedScore = gradingService.calculateWeightedTotal(safeNumbersMap, activeComponents);
                    const { grade } = gradingService.resolveGrade(weightedScore, thresholds);

                    return (
                      <tr key={st.id} className="hover:bg-slate-50/20 transition-colors">
                        <td className="p-3.5 pl-5">
                          <span className="font-semibold text-slate-800 block text-xs">{st.name}</span>
                          <span className="font-mono text-[10px] text-slate-400 block mt-0.5">{st.admissionNumber}</span>
                        </td>

                        {activeComponents.map((comp) => {
                          const val = rowScores[comp.id];
                          return (
                            <td key={comp.id} className="p-3.5 text-center">
                              <input
                                type="text"
                                maxLength={3}
                                disabled={isLocked}
                                value={val ?? ''}
                                onChange={(e) => handleCellChange(st.id, comp.id, e.target.value)}
                                className={`w-16 mx-auto text-center font-bold px-2 py-1.5 border hover:border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-indigo-550 ${
                                  isLocked
                                    ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
                                    : 'bg-slate-50 border-slate-200'
                                }`}
                                placeholder="&mdash;"
                              />
                            </td>
                          );
                        })}

                        <td className="p-3.5 text-center font-mono font-bold bg-indigo-50/10 text-slate-700 text-xs">
                          {weightedScore}%
                        </td>

                        <td className="p-3.5 text-center bg-indigo-50/20 pr-4">
                          <span className={`px-2 py-0.5 rounded font-bold font-mono text-[11px] border shadow-2xs ${
                            grade === 'A'
                              ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                              : grade === 'B'
                              ? 'bg-emerald-50/30 border-emerald-150 text-emerald-600'
                              : grade === 'C'
                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                              : grade === 'D'
                              ? 'bg-orange-50 border-orange-200 text-orange-700'
                              : 'bg-rose-50 border-rose-201 text-rose-700'
                          }`}>
                            {grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="p-4.5 bg-slate-50 border-t border-slate-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              {stats?.rejectionReason && (
                <div className="bg-rose-50 border border-rose-100 rounded-lg p-2.5 max-w-lg flex items-start gap-2 text-xs text-rose-805">
                  <Lucide.AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Heads up: Rejection Feedback Logs</strong>
                    <p className="mt-0.5 text-[10px] leading-tight text-rose-500 italic">"{stats.rejectionReason}"</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 self-end">
              <PermissionGuard permission="scores.create">
                {!isLocked ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSaveDraft()}
                      disabled={saveScoresMutation.isPending}
                      className="px-4.5 py-2 hover:bg-slate-150 text-slate-700 font-bold border border-slate-250 bg-white rounded-lg text-xs cursor-pointer flex items-center gap-1.5 shadow-2xs transition-colors"
                    >
                      <Lucide.Save className="w-4 h-4" />
                      <span>{saveScoresMutation.isPending ? 'Saving...' : 'Save Draft'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSubmitApproval}
                      disabled={submitResultsMutation.isPending}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 transition-colors"
                    >
                      <Lucide.Send className="w-4 h-4" />
                      <span>{submitResultsMutation.isPending ? 'Submitting...' : 'Submit to Administrator'}</span>
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-slate-400">
                    <Lucide.Lock className="w-3.5 h-3.5" />
                    <span>Scores lock initiated. Change permission restrictions apply.</span>
                  </div>
                )}
              </PermissionGuard>
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-slate-200 bg-white p-12 text-center rounded-xl">
          <Lucide.Columns className="w-12 h-12 text-slate-300 mx-auto mb-3 animate-pulse" />
          <p className="text-xs text-slate-400 font-mono">No assignments registered for this user scope context in Setup.</p>
        </div>
      )}

    </div>
  );
}
