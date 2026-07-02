/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { classService } from '../services/classService';
import { staffService } from '../services/staffService';
import { TeacherAssignment } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface AssignmentsTabProps {
  academicYearId: string;
}

export default function AssignmentsTab({ academicYearId }: AssignmentsTabProps) {
  // Queries
  const { data: assignments, isLoading: loadingAssignments } = classService.useAssignments(academicYearId);
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: staff, isLoading: loadingStaff } = staffService.useStaff();

  // Mutations
  const createAssignmentMutation = classService.useCreateAssignment();
  const deleteAssignmentMutation = classService.useDeleteAssignment();

  // UI State overlays
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  // Search/Filters
  const [classFilter, setClassFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');

  // Feedback notifications
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Form configurations
  const [formStaffId, setFormStaffId] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formClassId, setFormClassId] = useState('');

  const openAssignModal = () => {
    const educators = staff?.filter((s) => s.role === 'teacher') || [];
    setFormStaffId(educators.length > 0 ? educators[0].id : '');
    setFormSubject('');
    setFormClassId(classes && classes.length > 0 ? classes[0].id : '');
    setIsAssignOpen(true);
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStaffId || !formSubject.trim() || !formClassId) {
      setFeedback({ text: 'Validation Error: Pick an educator, specify subject string, and attach to classroom.', type: 'error' });
      return;
    }

    createAssignmentMutation.mutate(
      {
        staffId: formStaffId,
        subject: formSubject.trim(),
        classId: formClassId,
        academicYearId,
      },
      {
        onSuccess: (data) => {
          setIsAssignOpen(false);
          setFeedback({ text: `Ledger Updated: Successfully mapped subject "${data.subject}" to class.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4550);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handleDeleteAssignment = (id: string) => {
    deleteAssignmentMutation.mutate(
      { id, academicYearId },
      {
        onSuccess: () => {
          setFeedback({ text: 'Assignment mapping purged successfully from system.', type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
      }
    );
  };

  const filteredAssignments = assignments?.filter((asg) => {
    const matchesClass = classFilter ? asg.classId === classFilter : true;
    const matchesTeacher = teacherFilter ? asg.staffId === teacherFilter : true;
    return matchesClass && matchesTeacher;
  }) || [];

  if (loadingAssignments || loadingClasses || loadingStaff) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-555 mb-2" />
        <span>Parsing class subject mappings...</span>
      </div>
    );
  }

  const educators = staff?.filter((s) => s.role === 'teacher') || [];

  return (
    <div className="space-y-6" id="assignments_workspace">
      
      {/* Toast alarms */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="assignments_toast"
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

      {/* Main mapping layout panel */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Subject Faculty assignments
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Construct logical maps linking Teachers to Subject topics inside Classroom arm context codes.
            </p>
          </div>

          <PermissionGuard permission="school.edit">
            <button
              onClick={openAssignModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer select-none"
            >
              <Lucide.Link className="w-4 h-4" />
              <span>Map Subject Educator</span>
            </button>
          </PermissionGuard>
        </div>

        {/* Filter bar options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/50 p-4 rounded-xl border border-slate-150">
          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Class division locator
            </label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Classes</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Lead Educator filter
            </label>
            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Teachers</option>
              {educators.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subject Map Listing table */}
        <div className="overflow-x-auto">
          {filteredAssignments.length === 0 ? (
            <div className="text-center p-8 border-2 border-dashed border-slate-100 rounded-xl">
              <Lucide.Combine className="w-8 h-8 text-slate-350 mx-auto mb-2 animate-pulse" />
              <p className="text-xs text-slate-400 font-mono">No active school subject maps registered for criteria select.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-slate-600 font-mono font-medium">
                  <th className="p-3">Academic Classroom Target</th>
                  <th className="p-3">Authorized Subject Area</th>
                  <th className="p-3">Appointed Subject Teacher</th>
                  <th className="p-3">Email Contact</th>
                  <th className="p-3 text-right">Control</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.map((asg) => {
                  const teacher = staff?.find((s) => s.id === asg.staffId);
                  const room = classes?.find((c) => c.id === asg.classId);

                  return (
                    <tr key={asg.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-all">
                      <td className="p-3">
                        <strong className="text-slate-800 text-xs">{room ? room.name : 'Unknown Class'}</strong>
                        <span className="block text-[10px] font-mono text-slate-400">Class ID: {asg.classId}</span>
                      </td>
                      <td className="p-3 font-semibold text-indigo-700">
                        <span className="bg-indigo-50/50 text-indigo-755 border border-indigo-200 px-2 py-0.5 rounded font-mono font-bold uppercase text-[10px]">
                          {asg.subject}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-slate-900">{teacher ? teacher.name : 'Unknown Staff'}</td>
                      <td className="p-3 font-mono text-slate-500">{teacher ? teacher.email : 'N/A'}</td>
                      <td className="p-3 text-right">
                        <PermissionGuard permission="school.edit">
                          <button
                            onClick={() => handleDeleteAssignment(asg.id)}
                            className="px-2.5 py-1 text-rose-600 font-bold hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded cursor-pointer text-[10px] transition-colors"
                          >
                            Revoke Map
                          </button>
                        </PermissionGuard>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Map Subject Overlay */}
      {isAssignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Configure Subject Assignment</h4>
              <button onClick={() => setIsAssignOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Subject Area Label</label>
                <input
                  type="text"
                  placeholder="e.g. Chemistry, Advanced Calculus"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Appoint Subject Teacher</label>
                  <select
                    value={formStaffId}
                    onChange={(e) => setFormStaffId(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                    required
                  >
                    <option value="" disabled>Select Teacher</option>
                    {educators.map((edu) => (
                      <option key={edu.id} value={edu.id}>
                        {edu.name} ({edu.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Target Classroom Context</label>
                  <select
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                    required
                  >
                    <option value="" disabled>Select Classroom Context</option>
                    {classes?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAssignmentMutation.isPending || educators.length === 0 || !classes || classes.length === 0}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer disabled:bg-slate-200"
                >
                  {createAssignmentMutation.isPending ? 'Syncing...' : 'Register Subject Mapping'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
