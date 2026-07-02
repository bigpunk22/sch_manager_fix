/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { usePlatform } from '../../../store';
import { roleService, CustomRole, loadRolesFromSupabase } from '../../../services/roleService';
import { PERMISSIONS } from '../../../permissions/permissions';
import { ROLE_LABELS, UserRole } from '../../../permissions/rolePermissions';
import * as Lucide from 'lucide-react';

// Organized categories of fine-grained permissions for user-friendly checkbox lists
const PERMISSION_CATEGORIES = [
  {
    id: 'dashboard',
    name: 'Dashboard Overview',
    description: 'Access to the core student performance charts, timeline feed, and overall school indices.',
    scopes: [
      { node: PERMISSIONS.DASHBOARD_VIEW, label: 'View Dashboard & Performance Timeline' }
    ]
  },
  {
    id: 'school_config',
    name: 'School Setup & Configurations',
    description: 'Management of terminal academic calendars, school identity data, grading boundaries, and workspace configurations.',
    scopes: [
      { node: PERMISSIONS.SCHOOL_VIEW, label: 'View School Setup Options' },
      { node: PERMISSIONS.SCHOOL_EDIT, label: 'Modify School Identity, Grading Scales, & Calendars' }
    ]
  },
  {
    id: 'people',
    name: 'Directory Registers & Staffing',
    description: 'Creating, updating, and removing directory entries for students, guardians, academic leads, and classroom maps.',
    scopes: [
      { node: PERMISSIONS.STUDENTS_VIEW, label: 'View Students Registry' },
      { node: PERMISSIONS.STUDENTS_CREATE, label: 'Register New Students' },
      { node: PERMISSIONS.STUDENTS_EDIT, label: 'Edit Student Details' },
      { node: PERMISSIONS.STUDENTS_DELETE, label: 'Expel/Delete Student Records' },
      { node: PERMISSIONS.PARENTS_VIEW, label: 'View Guardians Directory' },
      { node: PERMISSIONS.PARENTS_CREATE, label: 'Link and Register New Guardians' },
      { node: PERMISSIONS.STAFF_VIEW, label: 'View Academic Staff & HR Payroll statuses' },
      { node: PERMISSIONS.STAFF_CREATE, label: 'Add and Provision Education Staff Profiles' }
    ]
  },
  {
    id: 'daily_ops',
    name: 'Daily Operations & Rosters',
    description: 'Reviewing and linking daily attendance books across student classrooms.',
    scopes: [
      { node: PERMISSIONS.ATTENDANCE_VIEW, label: 'View Attendance Records' },
      { node: PERMISSIONS.ATTENDANCE_MARK, label: 'Submit Daily Attendance Book' }
    ]
  },
  {
    id: 'academics',
    name: 'Grading Books & Exam Results',
    description: 'Setting assessments, entering grade records, and publishing term/final cards.',
    scopes: [
      { node: PERMISSIONS.SCORES_VIEW, label: 'View Scores Ledger' },
      { node: PERMISSIONS.SCORES_CREATE, label: 'Input Assessments & Assignment Marks' },
      { node: PERMISSIONS.RESULTS_VIEW, label: 'View Final Grade Cards / Exam Registers' },
      { node: PERMISSIONS.RESULTS_PUBLISH, label: 'Publish Certified Term Results to Public Portals' }
    ]
  },
  {
    id: 'finance',
    name: 'Bursary Ledger & Fee Payments',
    description: 'Building fee categories, drafting ledger invoices, tracking staff expenses, and reviewing school balances.',
    scopes: [
      { node: PERMISSIONS.FINANCE_VIEW, label: 'View Financial Balance Sheet' },
      { node: PERMISSIONS.FINANCE_CREATE, label: 'Draft Tuition Fee Invoices & Register Expenses' },
      { node: PERMISSIONS.FINANCE_APPROVE, label: 'Approve Pending Budget Expenditures' }
    ]
  },
  {
    id: 'logistics',
    name: 'Transport Fleets & MASS Messaging',
    description: 'Coordinating bus lines, broadcasting massive email/SMS alerts, and scheduling parent news notifications.',
    scopes: [
      { node: PERMISSIONS.COMMUNICATION_VIEW, label: 'View Alerts Broadcast Workspace' },
      { node: PERMISSIONS.COMMUNICATION_SEND, label: 'Send Terminal MASS Broadcast Alerts' },
      { node: PERMISSIONS.TRANSPORT_VIEW, label: 'View School Fleet Lines' },
      { node: PERMISSIONS.TRANSPORT_MANAGE, label: 'Modify Bus Captain assignments and GPS checkpoints' }
    ]
  },
  {
    id: 'reports',
    name: 'Analytical Reports & Audits',
    description: 'Analytical report exports covering academic performance, financial sheets, and SaaS audit telemetry logs.',
    scopes: [
      { node: PERMISSIONS.REPORTS_VIEW, label: 'Compile and View Strategic Reports' }
    ]
  }
];

export default function RolesPermissionsConfig() {
  const { activeTenant, currentUser, setCurrentUser } = usePlatform();
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [selectedRole, setSelectedRole] = useState<CustomRole | null>(null);
  
  // Form states for creating/editing role
  const [isEditing, setIsEditing] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [rolePermissions, setRolePermissions] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Initialize roles from state
  useEffect(() => {
    if (activeTenant?.id) {
      loadRolesFromSupabase(activeTenant.id).then((loaded) => {
        setRoles(loaded);
      }).catch(() => {
        setRoles(roleService.getRolesForTenant(activeTenant.id));
      });
    }
  }, [activeTenant]);

  const showStatus = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleStartCreate = () => {
    setSelectedRole(null);
    setRoleName('');
    setRoleDescription('');
    setRolePermissions([PERMISSIONS.DASHBOARD_VIEW]);
    setIsEditing(true);
  };

  const handleStartEdit = (role: CustomRole) => {
    setSelectedRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description);
    setRolePermissions(role.permissions);
    setIsEditing(true);
  };

  const handlePermissionToggle = (node: string) => {
    setRolePermissions((prev) => {
      if (prev.includes(node)) {
        // Prevent disabling dashboard view as a convenience fallback safeguard
        if (node === PERMISSIONS.DASHBOARD_VIEW) return prev;
        return prev.filter((p) => p !== node);
      } else {
        return [...prev, node];
      }
    });
  };

  const handleToggleCategoryAll = (scopes: Array<{ node: string }>, active: boolean) => {
    const nodes = scopes.map(s => s.node);
    setRolePermissions((prev) => {
      if (active) {
        // Remove all nodes
        const filtered = prev.filter(p => !nodes.includes(p));
        // Keep DASHBOARD_VIEW as safeguard
        if (nodes.includes(PERMISSIONS.DASHBOARD_VIEW) && !filtered.includes(PERMISSIONS.DASHBOARD_VIEW)) {
          filtered.push(PERMISSIONS.DASHBOARD_VIEW);
        }
        return filtered;
      } else {
        // Add all nodes
        const added = [...prev];
        nodes.forEach(n => {
          if (!added.includes(n)) added.push(n);
        });
        return added;
      }
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      showStatus('Role Name cannot be empty.', 'error');
      return;
    }

    const tenantId = activeTenant.id;
    const roleId = selectedRole?.id || `role_${Date.now().toString(36)}`;
    const isSystem = selectedRole?.isSystem || false;

    const updatedRole: CustomRole = {
      id: roleId,
      name: roleName.trim(),
      description: roleDescription.trim(),
      permissions: rolePermissions,
      isSystem
    };

    roleService.saveRole(tenantId, updatedRole).then((newRolesList) => {
      setRoles(newRolesList);
      
      // If the active current user is simulating OR holding this role right now, sync their session instantly to reload tabs!
      if (currentUser && currentUser.role === roleId) {
        setCurrentUser({
          ...currentUser,
          role: roleId
        });
      }

      setIsEditing(false);
      setSelectedRole(null);
      showStatus(`Role "${updatedRole.name}" saved and synchronized with the workspace ledger!`);
    }).catch(err => {
      showStatus('Failed to sync role changes to database.', 'error');
    });
  };

  const handleDelete = (roleId: string, name: string) => {
    if (window.confirm(`Are you sure you want to permanently delete the custom role "${name}"? Users holding this role will lose their active permissions.`)) {
      const tenantId = activeTenant.id;
      roleService.deleteRole(tenantId, roleId).then((newRolesList) => {
        setRoles(newRolesList);
        showStatus(`Role "${name}" deleted.`);

        // If active user held that, fallback to basic student/parent
        if (currentUser && currentUser.role === roleId) {
          setCurrentUser({
            ...currentUser,
            role: 'student'
          });
        }
      }).catch(err => {
        showStatus('Failed to delete role from database.', 'error');
      });
    }
  };

  const handleResetToDefault = () => {
    if (window.confirm('Are you sure you want to reset all custom roles back to default system templates? This will overwrite your modifications.')) {
      const tenantId = activeTenant.id;
      roleService.resetRoles(tenantId).then((defaults) => {
        setRoles(defaults);
        showStatus('All roles restored to default institutional templates.');

        // Sync active session role
        if (currentUser) {
          const found = defaults.find(d => d.id === currentUser.role);
          if (!found) {
            setCurrentUser({
              ...currentUser,
              role: 'school_admin'
            });
          }
        }
      }).catch(err => {
        showStatus('Failed to reset roles in database.', 'error');
      });
    }
  };

  // Switch the simulated user session into this role immediately to check tabs in real-time
  const handleSimulateRole = (roleId: string, roleName: string) => {
    if (!currentUser) return;
    const updatedUser = {
      ...currentUser,
      role: roleId
    };
    setCurrentUser(updatedUser);
    
    // Fire dynamic synchronization event to refresh tabs
    window.dispatchEvent(new Event('sms_permissions_updated'));
    
    showStatus(`Simulated Session Swapped! You are now viewing the workspace as: "${roleName}".`, 'success');
  };

  return (
    <div className="space-y-6" id="roles_permissions_module">
      
      {/* Title Header with info text */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Lucide.ShieldAlert className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 font-sans">
              School Role Creator & Permission Matrix
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
            Create zero-trust dynamic roles tailored precisely to your school operations. System menus, modules, and route guards will lock and authorize dynamically based on the permission checklist below.
          </p>
        </div>
        {!isEditing && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleResetToDefault}
              className="px-3 py-1.5 border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 select-none"
              title="Reset configuration values"
            >
              <Lucide.RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Templates</span>
            </button>
            <button
              onClick={handleStartCreate}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm select-none"
            >
              <Lucide.PlusCircle className="w-4 h-4" />
              <span>Create Dynamic Role</span>
            </button>
          </div>
        )}
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-xl text-xs font-semibold font-mono flex items-center gap-2.5 shadow-xs transition-all animate-bounce ${
          statusMessage.type === 'error' 
            ? 'bg-rose-50 border border-rose-200 text-rose-800' 
            : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
        }`}>
          {statusMessage.type === 'error' ? (
            <Lucide.ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
          ) : (
            <Lucide.CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {isEditing ? (
        /* CREATE / EDIT ROLE FORM PANEL */
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs animate-fadeIn space-y-6">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/60 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-mono text-indigo-600 uppercase font-bold tracking-wider">Configuration Panel</span>
              <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                {selectedRole ? `Edit Role Matrix: "${selectedRole.name}"` : 'Construct New Autonomous Role'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setSelectedRole(null);
              }}
              className="text-slate-400 hover:text-slate-600 font-mono text-xs cursor-pointer select-none"
            >
              Cancel Edit ✕
            </button>
          </div>

          <div className="p-6 space-y-6">
            
            {/* Primary Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-b border-slate-100 pb-5">
              <div className="space-y-1.5 md:col-span-1">
                <label className="block text-[10px] font-mono uppercase tracking-wider font-bold text-slate-400">
                  Role Name
                </label>
                <input
                  type="text"
                  required
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  placeholder="e.g. Mathematics Coordinator"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-800"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-[10px] font-mono uppercase tracking-wider font-bold text-slate-400">
                  Purpose / Description
                </label>
                <input
                  type="text"
                  value={roleDescription}
                  onChange={(e) => setRoleDescription(e.target.value)}
                  placeholder="e.g. Leads assessments configuration and curriculum mapping across junior grades."
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 font-medium text-slate-800"
                />
              </div>
            </div>

            {/* Permissions Categories Grid Checklist */}
            <div className="space-y-5">
              <div>
                <h5 className="text-xs font-bold text-slate-900">Fine-Grained Permissions Matrix</h5>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Select key operational capabilities to inject into the user profile. Enabling a category unlocks the corresponding sidebar tabs and unlocks related dashboard statistics.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {PERMISSION_CATEGORIES.map((cat) => {
                  const currentScopes = cat.scopes.map(s => s.node);
                  const activeCount = rolePermissions.filter(p => currentScopes.includes(p)).length;
                  const isAllActive = activeCount === currentScopes.length;

                  return (
                    <div 
                      key={cat.id} 
                      className="border border-slate-150 rounded-xl overflow-hidden bg-slate-50/20 shadow-2xs hover:border-slate-300 hover:bg-slate-50/40 transition-all flex flex-col justify-between"
                      id={`scope_group_${cat.id}`}
                    >
                      <div className="p-4 bg-slate-50/45 border-b border-slate-100 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h6 className="text-[11.5px] font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                            {cat.name}
                          </h6>
                          <p className="text-[9.5px] text-slate-400 mt-1 leading-relaxed">{cat.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleCategoryAll(cat.scopes, isAllActive)}
                          className="shrink-0 text-[10px] font-bold font-mono text-indigo-600 hover:text-indigo-850 bg-indigo-50 hover:bg-indigo-150 border border-indigo-150/50 px-2 py-0.5 rounded cursor-pointer select-none"
                        >
                          {isAllActive ? 'Deselect All' : 'Select All'}
                        </button>
                      </div>

                      <div className="p-4 space-y-2.5">
                        {cat.scopes.map((scope) => {
                          const isChecked = rolePermissions.includes(scope.node);
                          const isDisabled = scope.node === PERMISSIONS.DASHBOARD_VIEW; // fallback shield

                          return (
                            <label 
                              key={scope.node} 
                              className={`flex items-start gap-2.5 p-2 rounded-lg border transition-colors cursor-pointer select-none text-[10.5px] ${
                                isChecked 
                                  ? 'bg-white border-indigo-200 text-indigo-950 font-semibold' 
                                  : 'bg-slate-50/30 border-slate-150 text-slate-500 hover:bg-white hover:border-slate-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={isDisabled}
                                onChange={() => handlePermissionToggle(scope.node)}
                                className="mt-0.5 h-3.5 w-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500 transition-colors cursor-pointer"
                              />
                              <div className="min-w-0 pr-1 leading-tight">
                                <span className={isChecked ? 'text-slate-800' : 'text-slate-500'}>
                                  {scope.label}
                                </span>
                                <code className="block text-[8px] font-mono text-slate-400 mt-1 uppercase">Node: {scope.node}</code>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Action buttons */}
            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                <Lucide.Fingerprint className="w-3.5 h-3.5 text-slate-400" />
                <span>Selected Permissions payload: {rolePermissions.length} / 22 nodes active</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setSelectedRole(null);
                  }}
                  className="px-4 py-2 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer select-none"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 select-none"
                >
                  <Lucide.ShieldCheck className="w-4 h-4" />
                  <span>Sync & Deploy Role</span>
                </button>
              </div>
            </div>

          </div>
        </form>
      ) : (
        /* ROLES DIRECTORY GRID */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest leading-none">
                Active Roles Config Index
              </h4>
              <span className="text-[9px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded font-extrabold">{roles.length} ROLES</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {roles.map((r) => {
                const isActiveRole = currentUser?.role === r.id;
                return (
                  <div 
                    key={r.id}
                    className={`bg-white border rounded-xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-all ${
                      isActiveRole 
                        ? 'border-indigo-500 ring-1 ring-indigo-500/10' 
                        : 'border-slate-200 hover:border-slate-350 hover:shadow-xs'
                    }`}
                    id={`role_card_${r.id}`}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h5 className="text-xs font-bold text-slate-900 tracking-tight flex items-center gap-1.5 flex-wrap">
                            {r.name}
                            {r.isSystem && (
                              <span className="text-[8px] bg-slate-100 text-slate-500 font-mono font-bold px-1.5 py-0.2 rounded border shadow-2xs">SYSTEM</span>
                            )}
                          </h5>
                          <p className="text-[10px] font-mono text-slate-450 mt-1 uppercase tracking-wider">ID: {r.id}</p>
                        </div>
                        <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono font-bold text-[9px] px-2 py-0.5 rounded-md shrink-0">
                          {r.permissions.length} Scopes
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 mt-3 leading-relaxed min-h-[38px]">
                        {r.description || 'No operational description has been added for this dynamic role.'}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-2 items-center justify-between">
                      {/* Interactive sandbox swapper clicker */}
                      <button
                        onClick={() => handleSimulateRole(r.id, r.name)}
                        className={`text-[9.5px] font-bold font-mono px-3 py-1.2 rounded-lg border cursor-pointer select-none transition-all flex items-center gap-1 ${
                          isActiveRole
                            ? 'bg-emerald-600 text-white border-emerald-500 font-extrabold shadow-sm shadow-emerald-600/10'
                            : 'bg-indigo-50/40 text-indigo-700 hover:bg-indigo-100/50 border-indigo-150/50'
                        }`}
                        title="Assume this role for your active browser view"
                      >
                        {isActiveRole ? (
                          <>
                            <Lucide.Play className="w-3 h-3 fill-white" />
                            <span>SESSION ACTIVE</span>
                          </>
                        ) : (
                          <>
                            <Lucide.Compass className="w-3 h-3" />
                            <span>SIMULATE NODE</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleStartEdit(r)}
                          className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded transition-colors cursor-pointer select-none"
                          title="Modify permission matrix"
                        >
                          <Lucide.Settings2 className="w-4 h-4" />
                        </button>
                        {!r.isSystem && (
                          <button
                            onClick={() => handleDelete(r.id, r.name)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-rose-50 rounded transition-colors cursor-pointer select-none"
                            title="Delete custom role record"
                          >
                            <Lucide.Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SIMULATOR QUICK INFO PANEL */}
          <div className="space-y-4">
            <div className="border-b pb-2">
              <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest leading-none">
                Interactive Validation
              </h4>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-white space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Lucide.Construction className="w-4.5 h-4.5 text-amber-500 shrink-0" />
                <h5 className="text-[11.5px] font-bold tracking-tight">Active IFrame Simulator Manual</h5>
              </div>

              <p className="text-[10.5px] text-slate-400 leading-relaxed font-sans">
                By pressing the <strong className="text-indigo-300 font-bold">Simulate</strong> button on any role card, you hijack the active login context inside your browser. 
              </p>

              <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-lg space-y-2 font-mono text-[10px] text-slate-350">
                <div className="flex items-center justify-between text-[9px] text-slate-500 font-bold border-b border-slate-900 pb-1.5 uppercase">
                  <span>Simulated Terminal State</span>
                  <span className="text-[#34d399] blink">● AUTHORIZED</span>
                </div>
                <p>• User Profile: <span className="text-white font-bold">{currentUser?.name}</span></p>
                <p>• Simulated Role ID: <span className="text-indigo-400 font-bold">"{currentUser?.role}"</span></p>
                <p>• Computed Active Tabs: <span className="text-rose-450 font-bold">{roles.find(r => r.id === currentUser?.role)?.permissions.length || 0} modules</span></p>
              </div>

              <div className="text-[10px] text-slate-400 leading-relaxed border-t border-slate-800/80 pt-3">
                Watch your **Sidebar Navigation Menu** rewrite itself in real-time as you toggle permission nodes and swap simulation sessions!
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
