/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { parentService } from '../services/parentService';
import { studentService } from '../services/studentService';
import { classService } from '../services/classService';
import { Parent, Student } from '../types';
import { PermissionGuard } from '../../../permissions';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';

interface ParentsTabProps {
  academicYearId: string;
}

export default function ParentsTab({ academicYearId }: ParentsTabProps) {
  // Queries
  const { data: parents, isLoading: loadingParents } = parentService.useParents();
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);
  const { data: classes } = classService.useClasses(academicYearId);

  // Mutations
  const createParentMutation = parentService.useCreateParent();
  const updateParentMutation = parentService.useUpdateParent();

  // Selected parent to view portal (fees/results)
  const [inspectingParentId, setInspectingParentId] = useState<string | null>(null);
  const { data: portalData, isLoading: loadingPortal } = parentService.useParentPortalData(inspectingParentId || '', academicYearId);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');

  // UI state overlays
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);

  // Feedback notifications
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Creation/Edit Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formSelectedStudentIds, setFormSelectedStudentIds] = useState<string[]>([]);

  const handleToggleStudentLink = (studentId: string) => {
    if (formSelectedStudentIds.includes(studentId)) {
      setFormSelectedStudentIds(formSelectedStudentIds.filter((id) => id !== studentId));
    } else {
      setFormSelectedStudentIds([...formSelectedStudentIds, studentId]);
    }
  };

  const openCreateModal = () => {
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormSelectedStudentIds([]);
    setIsCreateOpen(true);
  };

  const handleCreateParent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formPhone.trim()) {
      setFeedback({ text: 'Validation Error: All guardian standard info fields are required.', type: 'error' });
      return;
    }

    if (formSelectedStudentIds.length === 0) {
      setFeedback({ text: 'Database Rule Conflict: Legal guardians must be linked to at least one valid enrolled student card. No orphan parent indexes allowed.', type: 'error' });
      return;
    }

    createParentMutation.mutate(
      {
        name: formName,
        email: formEmail,
        phone: formPhone,
        studentIds: formSelectedStudentIds,
      },
      {
        onSuccess: (data) => {
          setIsCreateOpen(false);
          setFeedback({ text: `Guardian card "${data.name}" successfully committed to database registry.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const openEditModal = (parent: Parent) => {
    setEditingParent(parent);
    setFormName(parent.name);
    setFormEmail(parent.email);
    setFormPhone(parent.phone);
    setFormSelectedStudentIds(parent.studentIds);
  };

  const handleEditParent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingParent) return;

    if (formSelectedStudentIds.length === 0) {
      setFeedback({ text: 'Database Rule Conflict: Legal guardians must be linked to at least one valid student record to prevent orphan profiles.', type: 'error' });
      return;
    }

    updateParentMutation.mutate(
      {
        id: editingParent.id,
        name: formName,
        email: formEmail,
        phone: formPhone,
        studentIds: formSelectedStudentIds,
      },
      {
        onSuccess: (data) => {
          setEditingParent(null);
          setFeedback({ text: `Guardian record details for "${data.name}" updated successfully.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
          if (inspectingParentId === data.id) {
            // refresh inspection drawer
            setInspectingParentId(null);
            setTimeout(() => setInspectingParentId(data.id), 200);
          }
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const filteredParents = parents?.filter((p) => {
    const query = searchQuery.toLowerCase();
    const matchesQuery = p.name.toLowerCase().includes(query) || 
                         p.email.toLowerCase().includes(query) || 
                         p.phone.includes(query);
    return matchesQuery;
  }) || [];

  if (loadingParents || loadingStudents) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Parsing legal guardians hierarchy...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="parents_workspace">
      
      {/* Dynamic Toast Feedback */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="parents_toast"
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        
        {/* Left column: Parents ledger */}
        <div className="xl:col-span-2 border border-slate-200 bg-white p-5 rounded-xl shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
                Legal Guardians Index
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Parental gateways registered for pupils. Links are fully validated.
              </p>
            </div>

            <PermissionGuard permission="parents.create">
              <button
                onClick={openCreateModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer select-none"
              >
                <Lucide.PlusCircle className="w-4 h-4" />
                <span>Add Guardian</span>
              </button>
            </PermissionGuard>
          </div>

          <div className="relative">
            <Lucide.Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search parents by name, email, or telephone contact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-indigo-500 bg-slate-50"
            />
          </div>

          <div className="overflow-x-auto">
            {filteredParents.length === 0 ? (
              <div className="text-center p-8 border-2 border-dashed border-slate-100 rounded-xl">
                <p className="text-xs text-slate-500 font-mono">No matching guardian records found.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-600 font-mono font-medium">
                    <th className="p-3">Guardian Name</th>
                    <th className="p-3">Contact Email</th>
                    <th className="p-3">Telephone</th>
                    <th className="p-3">Linked Enrollees</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredParents.map((parent) => {
                    const linkedStudentsInYear = students?.filter((s) => parent.studentIds.includes(s.id)) || [];

                    return (
                      <tr
                        key={parent.id}
                        className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                          inspectingParentId === parent.id ? 'bg-indigo-50/20' : ''
                        }`}
                      >
                        <td className="p-3">
                          <span className="font-bold text-slate-900 block">{parent.name}</span>
                          <span className="text-[10px] font-mono text-slate-400">ID: {parent.id}</span>
                        </td>
                        <td className="p-3 text-slate-600 font-mono">{parent.email}</td>
                        <td className="p-3 text-slate-650 font-mono">{parent.phone}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {linkedStudentsInYear.length === 0 ? (
                              <span className="text-[10px] font-mono text-rose-500 bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded font-bold">
                                None Active this term
                              </span>
                            ) : (
                              linkedStudentsInYear.map((stud) => {
                                const room = classes?.find((c) => c.id === stud.classId);
                                return (
                                  <span
                                    key={stud.id}
                                    className="text-[9px] font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 px-1.5 py-0.5 rounded"
                                    title={room ? room.name : 'Class unassigned'}
                                  >
                                    {stud.name} ({room ? room.name : '?'})
                                  </span>
                                );
                              })
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right space-x-1">
                          <button
                            onClick={() => setInspectingParentId(parent.id)}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold transition-all text-[10px] cursor-pointer"
                          >
                            Inspect Portal
                          </button>
                          <PermissionGuard permission="parents.create">
                            <button
                              onClick={() => openEditModal(parent)}
                              className="px-2 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded font-bold transition-colors text-[10px] cursor-pointer"
                            >
                              Edit Links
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

        {/* Right column: Inspect Portal Dashboard (Fees & Results) */}
        <div className="xl:col-span-1">
          {!inspectingParentId ? (
            <div className="border border-slate-200 bg-slate-50 p-6 rounded-xl text-center shadow-xs">
              <Lucide.ShieldCheck className="w-8 h-8 text-slate-350 mx-auto mb-2" />
              <h4 className="text-xs font-bold text-slate-550 uppercase font-mono tracking-wider">
                Portal Inspector
              </h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Select a guardian from the directory ledger to launch their read-only dashboard preview, displaying linked fees and marks.
              </p>
            </div>
          ) : loadingPortal ? (
            <div className="border border-slate-200 bg-white p-6 rounded-xl text-center shadow-xs">
              <Lucide.RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-600 mb-2" />
              <span className="text-xs text-slate-400 font-mono">Loading dynamic portal parameters...</span>
            </div>
          ) : portalData ? (
            <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs space-y-5 animate-fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-150">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase font-mono">Guardian Portal Dashboard</h4>
                  <span className="text-[11px] text-slate-500">Preview representation for: <strong>{portalData.parent.name}</strong></span>
                </div>
                <button
                  onClick={() => setInspectingParentId(null)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                >
                  <Lucide.X className="w-4 h-4" />
                </button>
              </div>

              {/* Linked enrollees */}
              <div className="space-y-2">
                <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono tracking-wider">Linked Children Profiles</span>
                {portalData.pupils.length === 0 ? (
                  <p className="text-[11px] text-rose-500 font-mono">No active enrollees found linked to this system in {academicYearId}.</p>
                ) : (
                  <div className="space-y-2">
                    {portalData.pupils.map((pupil) => (
                      <div key={pupil.id} className="p-3 bg-slate-50 rounded-lg border border-slate-150 flex items-center justify-between">
                        <div>
                          <strong className="text-xs text-slate-800 block">{pupil.name}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">{pupil.admissionNumber}</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded-md">
                          {pupil.className}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dynamic fees (View Fees feature) */}
              <div className="space-y-2">
                <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono tracking-wider">Academics Invoices ledger</span>
                <div className="space-y-2">
                  {portalData.invoices.map((inv) => (
                    <div key={inv.id} className="p-3 border border-slate-150/80 rounded-lg flex flex-col gap-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400">{inv.studentName}</span>
                          <p className="text-[11px] text-slate-700 font-semibold leading-tight">{inv.category}</p>
                        </div>
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase shrink-0 ${
                            inv.status === 'paid'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : inv.status === 'unpaid'
                              ? 'bg-rose-50 border-rose-250 text-rose-700'
                              : 'bg-amber-55/10 border-amber-250 text-amber-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-mono border-t border-slate-100 pt-1.5">
                        <span className="text-slate-400">Due: {inv.dueDate}</span>
                        <strong className="text-slate-800 text-xs font-semibold">{inv.amount.toLocaleString()}.00 USD</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic results (View Results feature) */}
              <div className="space-y-2">
                <span className="block text-[9px] uppercase font-bold text-slate-400 font-mono tracking-wider">Report Cards Summary</span>
                <div className="space-y-3">
                  {portalData.grades.map((gCard) => (
                    <div key={gCard.studentId} className="p-3 bg-slate-50/50 rounded-lg border border-slate-150">
                      <strong className="text-[11px] font-bold text-indigo-700 block mb-2">{gCard.studentName}'s Marks</strong>
                      <div className="space-y-1.5">
                        {gCard.subjects.map((sub, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[11px] border-b border-slate-100 pb-1 font-medium">
                            <span className="text-slate-650">{sub.name}</span>
                            <div className="space-x-2 font-mono flex items-center">
                              <span className="text-slate-400 text-[10px]">Score: {sub.score}%</span>
                              <span className="px-1.5 py-0.2 bg-white border border-slate-250 text-slate-850 rounded font-bold text-[9px]">{sub.grade} (GPA: {sub.GPA.toFixed(1)})</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : null}
        </div>

      </div>

      {/* Save/Register Guardian Overlay */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-lg overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Register Legal Guardian</h4>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateParent} className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Full Name Descriptor</label>
                  <input
                    type="text"
                    placeholder="e.g. Harold Mercer"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Primary Contact Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. +1 555-0100"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Email Address Secure Sync</label>
                <input
                  type="email"
                  placeholder="e.g. h.mercer@gmail.com"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-mono"
                  required
                />
              </div>

              {/* Pupil linking lists (avoids orphans) */}
              <div className="space-y-2">
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
                  Link Student Enrollees <span className="text-rose-500">* (Min 1 required)</span>
                </label>
                <div className="max-h-48 overflow-y-auto border border-slate-200 bg-slate-50 p-3 rounded-lg space-y-2">
                  {students?.length === 0 ? (
                    <p className="text-[11px] text-rose-500 font-semibold">No students registered in active academic context to link.</p>
                  ) : (
                    students?.map((s) => {
                      const correlatedClass = classes?.find((c) => c.id === s.classId);
                      const isLinked = formSelectedStudentIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          className={`p-2 rounded border flex items-center justify-between text-xs transition-colors cursor-pointer select-none ${
                            isLinked ? 'bg-indigo-50/50 border-indigo-200 text-indigo-900 font-semibold' : 'bg-white border-slate-200'
                          }`}
                          onClick={() => handleToggleStudentLink(s.id)}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isLinked}
                              onChange={() => {}} // handled by row click
                            />
                            <span>{s.name} ({s.admissionNumber})</span>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            {correlatedClass ? correlatedClass.name : 'No Class'}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
                <span className="text-[10px] text-slate-400 block">Guardians must synchronize with at least one active child profile to bypass system checks.</span>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createParentMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {createParentMutation.isPending ? 'Syncing...' : 'Save Guardian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Guardian Overlay */}
      {editingParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-lg overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Edit Parent Connection</h4>
              <button onClick={() => setEditingParent(null)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditParent} className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Full Name</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Telephone</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Email Sync</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-mono"
                  required
                />
              </div>

              {/* Student linkage list check (prevents orphans) */}
              <div className="space-y-2">
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">
                  Link student enrollees <span className="text-rose-500">* (Min 1 required)</span>
                </label>
                <div className="max-h-48 overflow-y-auto border border-slate-200 bg-slate-50 p-3 rounded-lg space-y-2">
                  {students?.map((s) => {
                    const correlatedClass = classes?.find((c) => c.id === s.classId);
                    const isLinked = formSelectedStudentIds.includes(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`p-2 rounded border flex items-center justify-between text-xs transition-colors cursor-pointer select-none ${
                          isLinked ? 'bg-indigo-50/50 border-indigo-200 text-indigo-900 font-semibold' : 'bg-white border-slate-200'
                        }`}
                        onClick={() => handleToggleStudentLink(s.id)}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isLinked}
                            onChange={() => {}} // handled by row click
                          />
                          <span>{s.name} ({s.admissionNumber})</span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-400">
                          {correlatedClass ? correlatedClass.name : 'Unassigned'}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <span className="text-[10px] text-slate-400 block">No parent profiles can exist detached from pupils.</span>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setEditingParent(null)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateParentMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {updateParentMutation.isPending ? 'Syncing...' : 'Update Guardian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
