/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../../../store';
import { resultService } from '../services/resultService';
import { classService } from '../../people/services/classService';
import { staffService } from '../../people/services/staffService';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface ApprovalsTabProps {
  academicYearId: string;
}

export default function ApprovalsTab({ academicYearId }: ApprovalsTabProps) {
  const { currentUser } = usePlatform();

  // Selected review overlay state
  const [reviewContext, setReviewContext] = useState<{ classId: string; subject: string } | null>(null);
  const [rejectionComments, setRejectionComments] = useState('');
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Queries
  const { data: statuses, isLoading: loadingStatuses } = resultService.useResultStatuses(academicYearId);
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: staff, isLoading: loadingStaff } = staffService.useStaff();

  // Selected item review details (loads dynamically when modal opens!)
  const { data: classSummary, isLoading: loadingSummary } = resultService.useClassResultsSummary(
    reviewContext?.classId || '',
    reviewContext?.subject || '',
    academicYearId
  );

  // Mutations
  const approveMutation = resultService.useApproveResults();
  const rejectMutation = resultService.useRejectResults();
  const publishMutation = resultService.usePublishResults();
  const lockMutation = resultService.useLockResults();

  const handleApprove = (classId: string, subject: string) => {
    approveMutation.mutate(
      {
        classId,
        subject,
        academicYearId,
        ApproverId: currentUser.id,
      },
      {
        onSuccess: (data) => {
          setFeedback({ text: `Approved: "${data.subject}" grades ledger certified successfully.`, type: 'success' });
          setReviewContext(null);
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewContext || !rejectionComments.trim()) {
      setFeedback({ text: 'Validation Error: Written notes must clarify rejection reasoning.', type: 'error' });
      return;
    }

    rejectMutation.mutate(
      {
        classId: reviewContext.classId,
        subject: reviewContext.subject,
        academicYearId,
        reason: rejectionComments,
      },
      {
        onSuccess: (data) => {
          setFeedback({ text: `Rejected: "${data.subject}" returned back to draft state for correction.`, type: 'success' });
          setReviewContext(null);
          setShowRejectionForm(false);
          setRejectionComments('');
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handlePublish = (classId: string, subject: string) => {
    publishMutation.mutate(
      {
        classId,
        subject,
        academicYearId,
      },
      {
        onSuccess: (data) => {
          setFeedback({ text: `Published: "${data.subject}" results are now live for families and reports.`, type: 'success' });
          setReviewContext(null);
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handleLock = (classId: string, subject: string) => {
    lockMutation.mutate(
      {
        classId,
        subject,
        academicYearId,
      },
      {
        onSuccess: (data) => {
          setFeedback({ text: `Locked: "${data.subject}" ledger is fully finalized and read-only.`, type: 'success' });
          setReviewContext(null);
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  if (loadingStatuses || loadingClasses || loadingStaff) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-650 mb-2" />
        <span>Syncing approvals queue ledger...</span>
      </div>
    );
  }

  // Submitted / Active work records lists
  const activeApprovalEntries = statuses || [];

  return (
    <div className="space-y-6" id="approvals_workspace">
      
      {/* Toast alarms */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="approvals_toast"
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

      {/* Overview stats panel */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
          Results Approvals & Publishing Console
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Review grade distributions, approve class rosters, and authorize final publishing commands.
        </p>
      </div>

      {/* Listing matrix of all assignments status */}
      <div className="border border-slate-200 bg-white rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
          <h4 className="text-xs font-bold font-mono uppercase text-slate-705 tracking-wider">
            Academic Ledger Lifecycle Queue
          </h4>
        </div>

        <div className="overflow-x-auto">
          {activeApprovalEntries.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 font-mono">
              <Lucide.Inbox className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <span>No submitted or active grades registers active for approvals.</span>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-medium font-mono text-[10px] uppercase">
                  <th className="p-4">Roster & Classroom</th>
                  <th className="p-4">Subject</th>
                  <th className="p-4">Teacher / Submitted Details</th>
                  <th className="p-4 text-center">Lifecycle Status</th>
                  <th className="p-4 text-right">Actions Panel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeApprovalEntries.map((rec) => {
                  const rClass = classes?.find((c) => c.id === rec.classId);
                  const teacher = staff?.find((s) => s.id === rec.submittedBy);

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="p-4">
                        <strong className="text-slate-800 text-xs">{rClass ? rClass.name : 'Unknown Class'}</strong>
                        <span className="block text-[10px] text-slate-400 mt-0.5">ID: {rec.classId}</span>
                      </td>

                      <td className="p-4 font-semibold text-indigo-700">
                        <span className="bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded font-mono font-bold uppercase text-[10px]">
                          {rec.subject}
                        </span>
                      </td>

                      <td className="p-4">
                        {rec.submittedAt ? (
                          <>
                            <div className="font-semibold text-slate-700">{teacher ? teacher.name : 'Simulated Educator'}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {new Date(rec.submittedAt).toLocaleDateString()} &bull; {new Date(rec.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </>
                        ) : (
                          <span className="text-slate-400 font-mono">In Progress</span>
                        )}
                      </td>

                      <td className="p-4 text-center">
                        <span className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase border shadow-2xs ${
                          rec.status === 'draft'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : rec.status === 'submitted'
                            ? 'bg-blue-50 border-blue-200 text-blue-700 animate-pulse'
                            : rec.status === 'approved'
                            ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                            : rec.status === 'published'
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                            : 'bg-slate-100 border-slate-250 text-slate-600'
                        }`}>
                          {rec.status}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <button
                          onClick={() => setReviewContext({ classId: rec.classId, subject: rec.subject })}
                          className="px-3 py-1.5 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 transition-colors font-bold text-slate-700 border border-slate-200 hover:border-indigo-200 rounded-lg text-[10px] cursor-pointer"
                        >
                          Audit & Control
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Review Modal Panel (Loads specific parameters dynamically!) */}
      {reviewContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-xl w-full max-w-4xl overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-155 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold font-mono uppercase text-slate-705">
                  Audits Report Card compilation ledger
                </h4>
                <p className="text-[10px] text-slate-450 font-semibold mt-0.5">
                  Subject: <strong>{reviewContext.subject}</strong> &bull; Class: <strong>{classSummary?.className}</strong>
                </p>
              </div>

              <button onClick={() => { setReviewContext(null); setShowRejectionForm(false); }} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
              {loadingSummary ? (
                <div className="text-center p-12 text-indigo-600 font-mono text-xs animate-pulse">
                  Rendering grades aggregate summary...
                </div>
              ) : classSummary ? (
                <>
                  {/* Dynamic stats cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono">Class Percentage Avg</span>
                      <strong className="text-xl font-black text-slate-800 tracking-tight mt-1 block">{classSummary.averagePercentage}%</strong>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono">Successful Passes</span>
                      <strong className="text-xl font-black text-emerald-600 tracking-tight mt-1 block">{classSummary.passCount} / {classSummary.students.length} pupil(s)</strong>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono">Workflow Status</span>
                      <strong className="text-xl font-black text-indigo-600 tracking-tight capitalize mt-1 block">{classSummary.status}</strong>
                    </div>
                  </div>

                  {/* Class student summaries table */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-4 py-2 text-[10px] font-mono uppercase font-bold text-slate-500 border-b border-slate-200">
                      Roster Grades Allocation breakdown
                    </div>
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-mono font-medium text-[9px]">
                          <th className="p-3 pl-4">Enrollee Name</th>
                          <th className="p-3">Admission Number</th>
                          <th className="p-3 text-center bg-indigo-50/20">Weighted %</th>
                          <th className="p-3 text-center bg-indigo-50/40">Resolved Grade</th>
                          <th className="p-3 text-center">GPA weight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {classSummary.students.map((st) => (
                          <tr key={st.studentId} className="hover:bg-slate-50/50">
                            <td className="p-3 pl-4 font-semibold text-slate-800">{st.studentName}</td>
                            <td className="p-3 font-mono text-slate-400">{st.admissionNumber}</td>
                            <td className="p-3 text-center font-mono font-bold bg-indigo-50/10 text-slate-800">{st.totalWeightedScore}%</td>
                            <td className="p-3 text-center bg-indigo-50/20">
                              <span className={`px-2 py-0.5 rounded font-black font-mono text-[10px] ${
                                st.grade === 'A' ? 'bg-emerald-50 text-emerald-700' : st.grade === 'F' ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-7s00'
                              }`}>
                                {st.grade}
                              </span>
                            </td>
                            <td className="p-3 text-center font-bold text-slate-700">{st.gpaPoint.toFixed(1)} Pts</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Rejection Written remarks box collapsible */}
                  {showRejectionForm && (
                    <form onSubmit={handleReject} className="p-4 bg-rose-50/50 border border-rose-100 rounded-xl space-y-3">
                      <label className="block text-[10px] uppercase font-bold text-rose-800 font-mono">
                        Provide correctional written comments for teacher
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="e.g. Pop Quizzes aggregate data displays an entry typo, please review Alex Mercer's logs and correct..."
                        value={rejectionComments}
                        onChange={(e) => setRejectionComments(e.target.value)}
                        className="w-full border border-rose-201 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-rose-400 focus:outline-rose-500 bg-white"
                      ></textarea>
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setShowRejectionForm(false)}
                          className="px-3 py-1.5 bg-white border border-slate-200 rounded text-slate-500 hover:text-slate-700 font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={rejectMutation.isPending}
                          className="px-4 py-1.5 bg-rose-600 text-white font-bold rounded hover:bg-rose-700"
                        >
                          {rejectMutation.isPending ? 'Sending...' : 'Confirm Rejection'}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              ) : null}
            </div>

            {/* Modal Actions controls */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-150 flex flex-wrap gap-3 justify-between items-center">
              <button
                type="button"
                onClick={() => { setReviewContext(null); setShowRejectionForm(false); }}
                className="px-4 py-2 hover:bg-slate-150 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer bg-white border border-slate-250"
              >
                Close Audit
              </button>

              <div className="flex items-center gap-3">
                <PermissionGuard permission="results.publish">
                  {classSummary && !showRejectionForm && (
                    <>
                      {classSummary.status === 'submitted' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowRejectionForm(true)}
                            className="px-4 py-2 hover:bg-rose-50 border border-rose-250 text-rose-700 font-bold text-xs rounded-lg cursor-pointer"
                          >
                            Reject & Send Feedback
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => handleApprove(classSummary.classId, classSummary.subject)}
                            disabled={approveMutation.isPending}
                            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs"
                          >
                            {approveMutation.isPending ? 'Approving...' : 'Approve & Certify'}
                          </button>
                        </>
                      )}

                      {classSummary.status === 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePublish(classSummary.classId, classSummary.subject)}
                            disabled={publishMutation.isPending}
                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs"
                          >
                            {publishMutation.isPending ? 'Publishing...' : 'Publish Results Live'}
                          </button>
                        </>
                      )}

                      {classSummary.status === 'published' && (
                        <button
                          type="button"
                          onClick={() => handleLock(classSummary.classId, classSummary.subject)}
                          disabled={lockMutation.isPending}
                          className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-lg cursor-pointer shadow-xs flex items-center gap-1.5"
                        >
                          <Lucide.Lock className="w-3.5 h-3.5" />
                          <span>{lockMutation.isPending ? 'Locking...' : 'Lock Permanent'}</span>
                        </button>
                      )}
                    </>
                  )}
                </PermissionGuard>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
