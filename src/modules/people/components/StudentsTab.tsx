/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { studentService } from '../services/studentService';
import { classService } from '../services/classService';
import { setupService } from '../../school-setup/services/setupService';
import { Student, StudentStatus } from '../types';
import { PermissionGuard, hasPermission } from '../../../permissions';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';

interface StudentsTabProps {
  academicYearId: string;
}

export default function StudentsTab({ academicYearId }: StudentsTabProps) {
  const { user } = usePlatform();

  // Queries
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: academicYears } = setupService.useAcademicYears();

  // Mutations
  const createStudentMutation = studentService.useCreateStudent();
  const updateStudentMutation = studentService.useUpdateStudent();
  const deactivateStudentMutation = studentService.useDeactivateStudent();
  const promoteMutation = studentService.usePromoteStudents();

  // Selected students for batch actions
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');

  // UI state overlays
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [isPromoteOpen, setIsPromoteOpen] = useState(false);
  const [promotionTargetYear, setPromotionTargetYear] = useState('');
  const [promotionTargetClass, setPromotionTargetClass] = useState('');

  // Feedback notifications
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Creation/Edit Form State
  const [formName, setFormName] = useState('');
  const [formGender, setFormGender] = useState<'male' | 'female' | 'other'>('male');
  const [formDob, setFormDob] = useState('');
  const [formClassId, setFormClassId] = useState('');
  const [formStatus, setFormStatus] = useState<StudentStatus>('active');

  // Trigger setup for target class lists matching a promotion year
  const { data: targetClasses } = classService.useClasses(promotionTargetYear);

  const openCreateModal = () => {
    if (classes && classes.length > 0) {
      setFormClassId(classes[0].id);
    } else {
      setFeedback({
        text: 'Configuration Error: You must register at least one Class in Academic Years config before organizing students.',
        type: 'error',
      });
      return;
    }
    setFormName('');
    setFormGender('male');
    setFormDob('2012-01-01');
    setFormStatus('active');
    setIsCreateOpen(true);
  };

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFeedback({ text: 'Validation Error: Student name descriptor cannot be empty.', type: 'error' });
      return;
    }

    createStudentMutation.mutate(
      {
        name: formName,
        gender: formFormatedGender(formGender),
        dob: formDob,
        classId: formClassId,
        academicYearId,
        status: 'active',
      },
      {
        onSuccess: (data) => {
          setIsCreateOpen(false);
          setFeedback({ text: `Student ${data.name} enrolled with ID ${data.admissionNumber}.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const formFormatedGender = (g: string): 'male' | 'female' | 'other' => {
    if (g === 'male' || g === 'female' || g === 'other') return g;
    return 'other';
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormName(student.name);
    setFormGender(student.gender);
    setFormDob(student.dob);
    setFormClassId(student.classId);
    setFormStatus(student.status);
  };

  const handleEditStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    updateStudentMutation.mutate(
      {
        id: editingStudent.id,
        updates: {
          name: formName,
          gender: formGender,
          dob: formDob,
          classId: formClassId,
          status: formStatus,
        },
      },
      {
        onSuccess: (data) => {
          setEditingStudent(null);
          setFeedback({ text: `Student record [${data.admissionNumber}] successfully updated.`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const handleDeactivate = (student: Student, targetStatus: StudentStatus) => {
    deactivateStudentMutation.mutate(
      { id: student.id, status: targetStatus },
      {
        onSuccess: (data) => {
          setFeedback({ text: `Student status successfully transitioned to [${data.status.toUpperCase()}].`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
      }
    );
  };

  const handleSelectStudent = (id: string) => {
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter((item) => item !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
    }
  };

  const handleSelectAll = (filteredStudents: Student[]) => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  const openPromoteModal = () => {
    if (selectedStudentIds.length === 0) {
      setFeedback({ text: 'Selection Required: Check at least one student checkbox to launch the promotion gate.', type: 'error' });
      return;
    }
    // Set default target academic year (e.g. next year or planned year)
    const activeIndex = academicYears?.findIndex((y) => y.id === academicYearId) ?? -1;
    if (academicYears && activeIndex !== -1 && activeIndex + 1 < academicYears.length) {
      setPromotionTargetYear(academicYears[activeIndex + 1].id);
    } else if (academicYears && academicYears.length > 0) {
      setPromotionTargetYear(academicYears[0].id);
    }
    setIsPromoteOpen(true);
  };

  const handleBatchPromote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promotionTargetYear || !promotionTargetClass) {
      setFeedback({ text: 'Selection Required: Both year and class target nodes must be designated.', type: 'error' });
      return;
    }

    promoteMutation.mutate(
      {
        studentIds: selectedStudentIds,
        targetYearId: promotionTargetYear,
        targetClassId: promotionTargetClass,
      },
      {
        onSuccess: (promoted) => {
          setIsPromoteOpen(false);
          setSelectedStudentIds([]);
          setFeedback({
            text: `Ledger Synced: Successfully promoted/enrolled ${promoted.length} students into the target Term registry.`,
            type: 'success',
          });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 5000);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  // Pre-filter calculations
  const filteredStudents = students?.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.admissionNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGender = genderFilter ? s.gender === genderFilter : true;
    const matchesStatus = statusFilter ? s.status === statusFilter : true;
    const matchesClass = classFilter ? s.classId === classFilter : true;

    return matchesSearch && matchesGender && matchesStatus && matchesClass;
  }) || [];

  if (loadingStudents || loadingClasses) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Syncing Student Ledger database nodes...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="students_workspace">
      
      {/* Toast Alert */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="students_toast"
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

      {/* Roster controls panel */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Enrolled Pupil Catalog
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Verify database entities linked to this specific academic context period.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <PermissionGuard permission="students.create">
              <button
                onClick={openCreateModal}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Lucide.UserPlus className="w-4 h-4" />
                <span>Enroll Student</span>
              </button>
            </PermissionGuard>

            <PermissionGuard permission="students.edit">
              <button
                onClick={openPromoteModal}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Lucide.TrendingUp className="w-4 h-4" />
                <span>Promote Selected</span>
              </button>
            </PermissionGuard>
          </div>
        </div>

        {/* Search grids */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/50 p-4 rounded-xl border border-slate-150">
          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Search parameters
            </label>
            <div className="relative mt-1">
              <Lucide.Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-[100%] pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-indigo-550 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Gender
            </label>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Genders</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Ledger Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="promo_pending">Promo Pending</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>

          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Class division
            </label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Classes</option>
              {classes?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pupils ledger table list */}
        <div className="mt-5 overflow-x-auto">
          {filteredStudents.length === 0 ? (
            <div className="text-center p-8 border-2 border-dashed border-slate-100 rounded-xl">
              <Lucide.Inbox className="w-8 h-8 text-slate-350 mx-auto mb-2" />
              <p className="text-xs text-slate-450 font-mono">No matching students found in the local cache registry.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-250 bg-slate-100 text-slate-600 font-mono font-semibold">
                  <th className="p-3 text-center w-10">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0}
                      onChange={() => handleSelectAll(filteredStudents)}
                    />
                  </th>
                  <th className="p-3">Admission ID</th>
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Gender</th>
                  <th className="p-3">Date Of Birth</th>
                  <th className="p-3">Class Anchor</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  const correlatedClass = classes?.find((c) => c.id === student.classId);
                  const isChecked = selectedStudentIds.includes(student.id);

                  return (
                    <tr
                      key={student.id}
                      className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                        isChecked ? 'bg-indigo-50/10' : ''
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectStudent(student.id)}
                        />
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-700">{student.admissionNumber}</td>
                      <td className="p-3 font-semibold text-slate-900">{student.name}</td>
                      <td className="p-3 capitalize text-slate-550">{student.gender}</td>
                      <td className="p-3 font-mono text-slate-550">{student.dob}</td>
                      <td className="p-3 font-semibold text-indigo-700">
                        {correlatedClass ? correlatedClass.name : 'Unassigned'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                            student.status === 'active'
                              ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                              : student.status === 'suspended'
                              ? 'bg-amber-50 border-amber-250 text-amber-700'
                              : student.status === 'deactivated'
                              ? 'bg-slate-100 border-slate-250 text-slate-600'
                              : 'bg-indigo-50 border-indigo-250 text-indigo-700'
                          }`}
                        >
                          {student.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5">
                        <PermissionGuard permission="students.edit">
                          <button
                            onClick={() => openEditModal(student)}
                            className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 font-bold border border-slate-200 rounded transition-colors cursor-pointer text-[10px]"
                          >
                            Edit
                          </button>
                        </PermissionGuard>

                        <PermissionGuard permission="students.delete">
                          {student.status !== 'deactivated' ? (
                            <button
                              onClick={() => handleDeactivate(student, 'deactivated')}
                              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded transition-colors cursor-pointer text-[10px]"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleDeactivate(student, 'active')}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded transition-colors cursor-pointer text-[10px]"
                            >
                              Re-activate
                            </button>
                          )}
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

      {/* Enroll Student Overlay */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Student Registration Ledger</h4>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400">FullName Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Michael Jordan"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-semibold text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Gender Identity</label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as any)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-755"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Date Of Birth</label>
                  <input
                    type="date"
                    value={formDob}
                    onChange={(e) => setFormDob(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-755 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400">Class Classroom Target</label>
                <select
                  value={formClassId}
                  onChange={(e) => setFormClassId(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-800 font-semibold"
                  required
                >
                  <option value="" disabled>Select Classroom</option>
                  {classes?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 block mt-1">Students must reside in a legitimate classroom.</span>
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
                  disabled={createStudentMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {createStudentMutation.isPending ? 'Enrolling...' : 'Commit Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Overlay */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Modify Student {editingStudent.admissionNumber}</h4>
              <button onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStudent} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400">Full Student Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-500 bg-slate-50 font-semibold text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Gender Identity</label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as any)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-755"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Date Of Birth</label>
                  <input
                    type="date"
                    value={formDob}
                    onChange={(e) => setFormDob(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-755 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Class Classroom</label>
                  <select
                    value={formClassId}
                    onChange={(e) => setFormClassId(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-800 font-semibold"
                    required
                  >
                    {classes?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400">Active Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-500 bg-slate-50 text-slate-800 font-semibold"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="promo_pending">Promo Pending</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateStudentMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {updateStudentMutation.isPending ? 'Syncing...' : 'Update Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Promotion Batch Flow Overlay */}
      {isPromoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-emerald-50 px-5 py-4 border-b border-emerald-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-emerald-800 flex items-center gap-1.5">
                <Lucide.TrendingUp className="w-4.5 h-4.5 text-emerald-600" />
                <span>Academic Promotion Portal</span>
              </h4>
              <button onClick={() => setIsPromoteOpen(false)} className="text-emerald-500 hover:text-emerald-700">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBatchPromote} className="p-5 space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-150 rounded-lg text-xs">
                <span className="block font-bold text-slate-605">SaaS Core System Promotion Audit:</span>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  You have highlighted <strong className="text-indigo-600">{selectedStudentIds.length}</strong> pupil nodes for historical promotion duplication. Historical data nodes for previous years remain unmodified.
                </p>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400">Target Academic Year Node</label>
                <select
                  value={promotionTargetYear}
                  onChange={(e) => {
                    setPromotionTargetYear(e.target.value);
                    setPromotionTargetClass('');
                  }}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-550 bg-slate-50 font-bold text-slate-800"
                  required
                >
                  <option value="" disabled>Select Target Year Anchor</option>
                  {academicYears?.filter((ay) => ay.id !== academicYearId).map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.name} ({ay.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400">Target Class Assignment</label>
                <select
                  value={promotionTargetClass}
                  onChange={(e) => setPromotionTargetClass(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-550 bg-slate-50 font-semibold text-slate-800"
                  required
                >
                  <option value="" disabled>Select target classroom</option>
                  {targetClasses?.map((tc) => (
                    <option key={tc.id} value={tc.id}>
                      {tc.name}
                    </option>
                  ))}
                </select>
                {(!targetClasses || targetClasses.length === 0) && promotionTargetYear && (
                  <p className="text-[10px] text-rose-500 font-semibold mt-1">
                    No classes mapped to the chosen year yet. Define target classes in Setup first!
                  </p>
                )}
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setIsPromoteOpen(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={promoteMutation.isPending || !promotionTargetClass}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer disabled:bg-slate-300"
                >
                  {promoteMutation.isPending ? 'Re-enrollment...' : 'Execute Promotion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
