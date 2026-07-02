/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { classService } from '../../people/services/classService';
import { studentService } from '../../people/services/studentService';
import { attendanceService } from '../services/attendanceService';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface AttendanceTabProps {
  academicYearId: string;
}

export default function AttendanceTab({ academicYearId }: AttendanceTabProps) {
  // Local state contexts
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('2026-05-31'); // Today's date default
  const [formRecords, setFormRecords] = useState<Record<string, { status: 'present' | 'absent' | 'late' | 'excused'; remarks: string }>>({});
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // TanStack queries
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);
  const { data: attendanceData, isLoading: loadingAttendance } = attendanceService.useAttendance(selectedClassId, selectedDate);

  // TanStack mutations
  const markAttendanceMutation = attendanceService.useMarkAttendance();

  // Pick first class implicitly once class registers load
  useEffect(() => {
    if (classes && classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  // Sync internal form state map when students roster or saved attendance entries modify
  useEffect(() => {
    if (students && selectedClassId) {
      const activeStudents = students.filter(
        (st) => st.classId === selectedClassId && st.status === 'active'
      );
      const initialMap: typeof formRecords = {};

      for (const st of activeStudents) {
        const saved = attendanceData?.find((att) => att.studentId === st.id);
        if (saved) {
          initialMap[st.id] = {
            status: saved.status,
            remarks: saved.remarks || '',
          };
        } else {
          // Defaults clean defaults for new sheets
          initialMap[st.id] = {
            status: 'present',
            remarks: '',
          };
        }
      }
      setFormRecords(initialMap);
    }
  }, [students, selectedClassId, attendanceData]);

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late' | 'excused') => {
    setFormRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setFormRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
  };

  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !selectedDate) {
      setFeedback({ text: 'Selection Error: Pick both classroom and date registers.', type: 'error' });
      return;
    }

    const payload = Object.entries(formRecords).map(([studentId, data]) => {
      const typedData = data as { status: 'present' | 'absent' | 'late' | 'excused'; remarks: string };
      return {
        studentId,
        classId: selectedClassId,
        date: selectedDate,
        status: typedData.status,
        remarks: typedData.remarks,
      };
    });

    markAttendanceMutation.mutate(
      {
        date: selectedDate,
        classId: selectedClassId,
        records: payload,
      },
      {
        onSuccess: () => {
          setFeedback({ text: 'Ledger Updated: Daily attendance registry submitted and certified.', type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  // Get active student enrollees
  const activeEnrollees = students?.filter(
    (st) => st.classId === selectedClassId && st.status === 'active'
  ) || [];

  if (loadingClasses || loadingStudents) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-600 mb-2" />
        <span>Synthesizing structural directories...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="attendance_workspace">
      
      {/* Toast Alert Banner */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="attendance_toast"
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

      {/* Select Filters Panel */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Select Classroom Target</label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:ring-indigo-500 focus:outline-indigo-505 bg-slate-50 text-slate-700"
          >
            {classes?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Date Range Register</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:ring-indigo-500 focus:outline-indigo-505 bg-slate-50 text-slate-700 font-mono"
          />
        </div>
      </div>

      {/* Roster form register sheet */}
      <form onSubmit={handleSaveAttendance} className="border border-slate-200 bg-white rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-bold font-mono uppercase text-slate-700 tracking-wider">
              Enrollees Attendance Registry
            </h3>
            <p className="text-[10px] text-slate-450 mt-0.5">
              Roster list of active student profiles mapped to selected criteria contexts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500">
              Total class size: <strong>{activeEnrollees.length}</strong> pupil(s)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loadingAttendance ? (
            <div className="p-12 text-center text-xs text-indigo-600 font-mono animate-pulse">
              Parsing day's registers ledger cache...
            </div>
          ) : activeEnrollees.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 font-mono">
              <Lucide.UserX className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <span>No active student profiles registered for selected academic year or class node.</span>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold font-mono text-[10px] uppercase">
                  <th className="p-4.5">Pupil Profile & Admission</th>
                  <th className="p-4.5">Attendance Status Control</th>
                  <th className="p-4.5">Log Comments / Actions Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeEnrollees.map((st) => {
                  const state = formRecords[st.id] || { status: 'present', remarks: '' };

                  return (
                    <tr key={st.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="p-4.5">
                        <div className="font-semibold text-slate-805">{st.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">{st.admissionNumber}</div>
                      </td>

                      <td className="p-4.5">
                        <div className="flex flex-wrap gap-2">
                          {[
                            { value: 'present', label: 'Present', color: 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 checked:bg-emerald-500 checked:text-white', activeClass: 'bg-emerald-500 text-white shadow-xs border-emerald-500' },
                            { value: 'absent', label: 'Absent', color: 'border-rose-201 text-rose-700 hover:bg-rose-50 checked:bg-rose-500 checked:text-white', activeClass: 'bg-rose-500 text-white shadow-s border-rose-500' },
                            { value: 'late', label: 'Late', color: 'border-amber-202 text-amber-700 hover:bg-amber-50 checked:bg-amber-500 checked:text-white', activeClass: 'bg-amber-500 text-white shadow-s border-amber-500' },
                            { value: 'excused', label: 'Excused', color: 'border-blue-200 text-blue-700 hover:bg-blue-50 checked:bg-blue-500 checked:text-white', activeClass: 'bg-blue-500 text-white shadow-xs border-blue-500' },
                          ].map((opt) => {
                            const isSelected = state.status === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleStatusChange(st.id, opt.value as any)}
                                className={`px-3 py-1.5 border rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? opt.activeClass
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="p-4.5">
                        <input
                          type="text"
                          placeholder="Log absence reason or feedback details..."
                          value={state.remarks}
                          onChange={(e) => handleRemarksChange(st.id, e.target.value)}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-slate-50 focus:bg-white focus:outline-indigo-505"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {activeEnrollees.length > 0 && (
          <div className="p-4.5 bg-slate-50 border-t border-slate-150 flex items-center justify-end">
            <PermissionGuard permission="attendance.mark" fallback={
              <p className="text-[10px] text-rose-500 font-mono font-semibold">
                Authorization Error: Your user role does not hold permissions to mark daily attendance sheets.
              </p>
            }>
              <button
                type="submit"
                disabled={markAttendanceMutation.isPending}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 transition-colors"
              >
                <Lucide.CheckSquare className="w-4 h-4" />
                <span>{markAttendanceMutation.isPending ? 'Saving...' : 'Commit Registers'}</span>
              </button>
            </PermissionGuard>
          </div>
        )}
      </form>

    </div>
  );
}
