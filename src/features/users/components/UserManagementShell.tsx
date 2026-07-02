/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolUsers } from '../hooks/useUsers';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell for administrators overseeing user directory rosters.
 */
export function UserManagementShell({ schoolId }: Props): React.ReactElement {
  const { users, isLoading, isError, error, updateUser, isUpdating } = useSchoolUsers(schoolId);

  if (isLoading) {
    return <div id="users_loading_shell">Downloading multi-tenant users ledger directory...</div>;
  }

  if (isError) {
    return (
      <div id="users_error_shell" className="text-red-600">
        Fatal: Failed to load school user directory. Trace: {error?.message}
      </div>
    );
  }

  const toggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    await updateUser({ userId, payload: { status: nextStatus as any } });
  };

  return (
    <div id="users_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Active Directory - User Roster</h3>
        <p className="text-xs text-slate-500 font-mono">School space isolated user catalog</p>
      </div>

      <div className="pt-2">
        <ul className="text-xs font-mono divide-y divide-slate-200">
          {users.map((u) => (
            <li key={u.id} className="py-2 flex justify-between items-center">
              <span>
                {u.firstName} {u.lastName} ({u.email}) - <strong className="text-slate-600">[{u.status}]</strong>
              </span>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => toggleUserStatus(u.id, u.status)}
                className="bg-slate-200 hover:bg-slate-300 rounded px-2 py-0.5"
              >
                Toggle State
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
