/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { classService } from '../services/classService';
import { staffService } from '../services/staffService';
import { studentService } from '../services/studentService';
import { ClassItem } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface ClassesTabProps {
  academicYearId: string;
}

export default function ClassesTab({ academicYearId }: ClassesTabProps) {
  // Queries
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: staff, isLoading: loadingStaff } = staffService.useStaff();
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);

  // Mutations
  const createClassMutation = classService.useCreateClass();
  const updateClassMutation = classService.useUpdateClass();

  // Active status/UI state overlays
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Feedback notifications
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Creation/Edit Form State
  const [formClassName, setFormClassName] = useState('');
  const [formArm, setFormArm] = useState('');
  const [formMainTeacherId, setFormMainTeacherId] = useState('');

  const openCreateModal = () => {
    setFormClassName('');
    setFormArm('');
    // Defaults to first academic teacher
    const firstTeacher = staff?.find((s) => s.role === 'teacher');
    setFormMainTeacherId(firstTeacher ? firstTeacher.id : '');
    setIsCreateOpen(true);
  };

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClassName.trim() || !formArm.trim() || !formMainTeacherId) {
      setFeedback({ text: 'Validation Error: Class name key, arm, and Lead Teacher fields must be set.', type: 'error' });
      return;
    }

    createClassMutation.mutate(
      {
        className: formClassName,
        arm: formArm,
        mainTeacherId: formMainTeacherId,
        academicYearId,
      },
      {
        onSuccess: (data) => {
          setIsCreateOpen(false);
          setFeedback({ text: `Classroom created: "${data.name}" successfully registered.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const openEditModal = (cls: ClassItem) => {
    setEditingClass(cls);
    setFormClassName(cls.className);
    setFormArm(cls.arm);
    setFormMainTeacherId(cls.mainTeacherId);
  };

  const handleEditClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass) return;

    updateClassMutation.mutate(
      {
        id: editingClass.id,
        className: formClassName,
        arm: formArm,
        name: `${formClassName} ${formArm}`.trim(),
        mainTeacherId: formMainTeacherId,
        academicYearId,
      },
      {
        onSuccess: (data) => {
          setEditingClass(null);
          setFeedback({ text: `Classroom "${data.name}" parameters updated successfully.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const filteredClasses = classes?.filter((c) => {
    return c.name.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  if (loadingClasses || loadingStaff || loadingStudents) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-550 mb-2" />
        <span>Synchronizing class indexes...</span>
      </div>
    );
  }

  const educators = staff?.filter((s) => s.role === 'teacher') || [];

  return (
    <div className="space-y-6" id="classes_workspace">
      
      {/* Toast alert indicator */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="classes_toast"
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

      {/* Main workspace section */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Academic Classrooms Setup
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Class structures contain standard names and arm suffix branches. Supports tracking enrollees automatically.
            </p>
          </div>

          <PermissionGuard permission="school.edit">
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer select-none"
            >
              <Lucide.LayoutGrid className="w-4 h-4" />
              <span>Spawn Classroom</span>
            </button>
          </PermissionGuard>
        </div>

        {/* Filter controls */}
        <div className="relative">
          <Lucide.Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search classes by formatted combined string label..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-indigo-505 bg-slate-50"
          />
        </div>

        {/* Classroom grids */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {filteredClasses.length === 0 ? (
            <div className="col-span-full text-center py-12 border border-dashed border-slate-105 rounded-xl">
              <Lucide.School className="w-8 h-8 text-slate-350 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-mono">No classrooms defined for the selected Academic Year.</p>
            </div>
          ) : (
            filteredClasses.map((cls) => {
              // Calculate enrollees linked here
              const enrollees = students?.filter((s) => s.classId === cls.id) || [];
              const mainTeacher = staff?.find((s) => s.id === cls.mainTeacherId);

              return (
                <div
                  key={cls.id}
                  className="border border-slate-200 hover:border-indigo-300 bg-white p-4.5 rounded-xl shadow-xs transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="text-base font-black text-slate-900 font-sans tracking-tight">{cls.name}</h4>
                        <span className="text-[10px] font-mono text-slate-400">Class Year Context: {academicYearId}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded text-[10px] font-mono">
                        <Lucide.Users className="w-3.5 h-3.5" />
                        <span>{enrollees.length} Pupils</span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-150 rounded-lg text-xs flex items-center gap-2">
                      <Lucide.UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="block text-[8px] uppercase font-bold text-slate-450 font-mono leading-tight">Lead Class Teacher</span>
                        <strong className="text-slate-700 font-semibold">{mainTeacher ? mainTeacher.name : 'No Educator Appointed'}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[10px]">
                    <div className="font-mono text-slate-400">
                      Standard: <strong className="text-slate-600">{cls.className}</strong> | Arm: <strong className="text-slate-600">{cls.arm}</strong>
                    </div>

                    <PermissionGuard permission="school.edit">
                      <button
                        onClick={() => openEditModal(cls)}
                        className="px-2.5 py-1.5 hover:bg-slate-50 text-indigo-650 font-bold border border-slate-200 bg-white rounded flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Lucide.Settings className="w-3 h-3" />
                        <span>Settings</span>
                      </button>
                    </PermissionGuard>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Spawn Classroom Overlay */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Spawn New Classroom Context</h4>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateClass} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Grade Standard</label>
                  <input
                    type="text"
                    placeholder="e.g.Grade 9"
                    value={formClassName}
                    onChange={(e) => setFormClassName(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Class Arm Suffix</label>
                  <input
                    type="text"
                    placeholder="e.g. Gold"
                    value={formArm}
                    onChange={(e) => setFormArm(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-510 bg-slate-50 font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Lead Class Teacher</label>
                <select
                  value={formMainTeacherId}
                  onChange={(e) => setFormMainTeacherId(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-semibold"
                  required
                >
                  <option value="" disabled>Select Classroom Lead</option>
                  {educators.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Academic)
                    </option>
                  ))}
                </select>
                {educators.length === 0 && (
                  <span className="text-[10px] text-rose-500 font-semibold block mt-1">
                    No academic teacher staff registered. Define staff in the Staff tab first.
                  </span>
                )}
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
                  disabled={createClassMutation.isPending || educators.length === 0}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer disabled:bg-slate-200"
                >
                  {createClassMutation.isPending ? 'Spawning...' : 'Publish Classroom'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Classroom Settings Overlay */}
      {editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Configure Classroom Settings</h4>
              <button onClick={() => setEditingClass(null)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditClass} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Grade Standard</label>
                  <input
                    type="text"
                    value={formClassName}
                    onChange={(e) => setFormClassName(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Class Arm Suffix</label>
                  <input
                    type="text"
                    value={formArm}
                    onChange={(e) => setFormArm(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Lead Class Teacher Appointment</label>
                <select
                  value={formMainTeacherId}
                  onChange={(e) => setFormMainTeacherId(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-semibold"
                  required
                >
                  {educators.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Academic)
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setEditingClass(null)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateClassMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {updateClassMutation.isPending ? 'Syncing...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
