/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { staffService } from '../services/staffService';
import { Staff, StaffRole } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

interface StaffTabProps {
  academicYearId: string;
}

const ROLES: { value: StaffRole; label: string }[] = [
  { value: 'teacher', label: 'Academic Teacher' },
  { value: 'school_admin', label: 'School Administrator' },
  { value: 'bursar', label: 'Financial Bursar' },
  { value: 'clerk', label: 'Operational Clerk / Staff' },
  { value: 'admin_secretary', label: 'Administrative Secretary' },
];

export default function StaffTab({ academicYearId }: StaffTabProps) {
  // Queries
  const { data: staff, isLoading: loadingStaff } = staffService.useStaff();

  // Mutations
  const createStaffMutation = staffService.useCreateStaff();
  const updateStaffMutation = staffService.useUpdateStaff();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // UI state overlays
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);

  // Feedback notifications
  const [feedback, setFeedback] = useState({ text: '', type: 'success' });

  // Creation/Edit Form State
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState<StaffRole>('teacher');
  const [formPayrollStatus, setFormPayrollStatus] = useState<'active' | 'leave' | 'terminated'>('active');

  const openCreateModal = () => {
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormRole('teacher');
    setFormPayrollStatus('active');
    setIsCreateOpen(true);
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim() || !formPhone.trim()) {
      setFeedback({ text: 'Validation Error: All staff info fields must be populated.', type: 'error' });
      return;
    }

    createStaffMutation.mutate(
      {
        name: formName,
        email: formEmail,
        phone: formPhone,
        role: formRole,
        payrollStatus: formPayrollStatus,
      },
      {
        onSuccess: (data) => {
          setIsCreateOpen(false);
          setFeedback({ text: `Roster Node: "${data.name}" successfully registered with role [${data.role.toUpperCase()}].`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const openEditModal = (member: Staff) => {
    setEditingStaff(member);
    setFormName(member.name);
    setFormEmail(member.email);
    setFormPhone(member.phone);
    setFormRole(member.role);
    setFormPayrollStatus(member.payrollStatus);
  };

  const handleEditStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    updateStaffMutation.mutate(
      {
        id: editingStaff.id,
        name: formName,
        email: formEmail,
        phone: formPhone,
        role: formRole,
        payrollStatus: formPayrollStatus,
      },
      {
        onSuccess: (data) => {
          setEditingStaff(null);
          setFeedback({ text: `Roster updated for "${data.name}" [Role: ${data.role.toUpperCase()}].`, type: 'success' });
          setTimeout(() => setFeedback({ text: '', type: 'success' }), 4500);
        },
        onError: (err) => {
          setFeedback({ text: err.message, type: 'error' });
        },
      }
    );
  };

  const filteredStaff = staff?.filter((s) => {
    const query = searchQuery.toLowerCase();
    const matchesQuery = s.name.toLowerCase().includes(query) || 
                         s.email.toLowerCase().includes(query) || 
                         s.phone.includes(query);
    const matchesRole = roleFilter ? s.role === roleFilter : true;
    return matchesQuery && matchesRole;
  }) || [];

  if (loadingStaff) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-550 mb-2" />
        <span>Parsing active personnel catalogs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="staff_workspace">
      
      {/* Dynamic Toast Feedback */}
      {feedback.text && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in border shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-850'
              : 'bg-rose-50 border-rose-100 text-rose-850'
          }`}
          id="staff_toast"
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

      {/* Staff main workspace listing */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
              Human Resources Directory
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              List of academic faculty and structural operators. Role structures drive fine-grained system permissions.
            </p>
          </div>

          <PermissionGuard permission="staff.create">
            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer select-none"
            >
              <Lucide.UserPlus className="w-4 h-4" />
              <span>Register Faculty</span>
            </button>
          </PermissionGuard>
        </div>

        {/* Filter toolbar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50/50 p-4 rounded-xl border border-slate-150">
          <div className="md:col-span-2">
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Search by properties
            </label>
            <div className="relative mt-1">
              <Lucide.Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by full name, email, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-indigo-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[9px] uppercase font-bold text-slate-400 font-mono">
              Role configuration
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-650 bg-white"
            >
              <option value="">All Roles</option>
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Staff roster grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {filteredStaff.length === 0 ? (
            <div className="col-span-full text-center py-10 border border-dashed border-slate-100 rounded-xl">
              <Lucide.UsersIcon className="w-7 h-7 text-slate-350 mx-auto mb-2 animate-bounce" />
              <p className="text-xs text-slate-400 font-mono">No matching faculty cards in the active database indexes.</p>
            </div>
          ) : (
            filteredStaff.map((member) => (
              <div
                key={member.id}
                className="border border-slate-200 hover:border-indigo-250 bg-slate-50/20 p-4 rounded-xl shadow-xs transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-tight">{member.name}</h4>
                      <span className="text-[10px] font-mono text-slate-400">UUID Ref: {member.id}</span>
                    </div>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border border-slate-200 uppercase ${
                        member.role === 'teacher'
                          ? 'bg-blue-50/50 text-blue-700 border-blue-200'
                          : member.role === 'school_admin'
                          ? 'bg-purple-50/50 text-purple-700 border-purple-200'
                          : member.role === 'bursar'
                          ? 'bg-emerald-50/50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>

                  <div className="space-y-1 mt-3 font-mono text-[10px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Lucide.Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{member.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Lucide.Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{member.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        member.payrollStatus === 'active'
                          ? 'bg-emerald-500 animate-pulse'
                          : member.payrollStatus === 'leave'
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                    ></span>
                    <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">
                      {member.payrollStatus} Status
                    </span>
                  </div>

                  <PermissionGuard permission="staff.create">
                    <button
                      onClick={() => openEditModal(member)}
                      className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-650 border border-slate-200 rounded text-[10px] font-bold select-none cursor-pointer flex items-center gap-1"
                    >
                      <Lucide.Edit className="w-3 h-3" />
                      <span>Edit details</span>
                    </button>
                  </PermissionGuard>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Register Staff Overlay */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Register Human Resource Node</h4>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono animate-pulse">Official Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mrs. Jane Doe"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Official Email</label>
                  <input
                    type="email"
                    placeholder="j.doe@company.edu"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Direct Telephone</label>
                  <input
                    type="tel"
                    placeholder="+1 555-0909"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Structural Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as StaffRole)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Contractual Status</label>
                  <select
                    value={formPayrollStatus}
                    onChange={(e) => setFormPayrollStatus(e.target.value as any)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                  >
                    <option value="active">Active Duty</option>
                    <option value="leave">On Approved Leave</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </div>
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
                  disabled={createStaffMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {createStaffMutation.isPending ? 'Committing...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Staff Settings Overlay */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white border border-slate-250 rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-scale-up">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
              <h4 className="text-xs font-bold font-mono uppercase text-slate-705">Configure Faculty Node</h4>
              <button onClick={() => setEditingStaff(null)} className="text-slate-400 hover:text-slate-600">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStaff} className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Full Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Primary Email</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Telephone</label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-indigo-550 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Role Node</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as StaffRole)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                  >
                    {ROLES.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Employment Status</label>
                  <select
                    value={formPayrollStatus}
                    onChange={(e) => setFormPayrollStatus(e.target.value as any)}
                    className="w-full mt-1.5 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:outline-indigo-505 bg-slate-50 font-bold text-slate-800"
                  >
                    <option value="active">Active Duty</option>
                    <option value="leave">On Approved Leave</option>
                    <option value="terminated">Terminated</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-150 pt-4 flex gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateStaffMutation.isPending}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
                >
                  {updateStaffMutation.isPending ? 'Syncing...' : 'Update Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
