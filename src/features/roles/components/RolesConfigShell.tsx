/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useTenantRoles } from '../hooks/useRoles';

interface Props {
  schoolId: string;
}

/**
 * Structural layout shell representing Database-driven dynamic RBAC definitions.
 */
export function RolesConfigShell({ schoolId }: Props): React.ReactElement {
  const { roles, isLoading, isError, error, createRole, isCreating } = useTenantRoles(schoolId);

  if (isLoading) {
    return <div id="roles_loading_shell">Compiling database dynamic roles definitions...</div>;
  }

  if (isError) {
    return (
      <div id="roles_error_shell" className="text-red-600">
        Fatal: Failed to load auth roles context. Trace: {error?.message}
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const code = formData.get('code') as string;
    const name = formData.get('name') as string;

    await createRole({ code, name });
    e.currentTarget.reset();
  };

  return (
    <div id="roles_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>DB-Driven RBAC Roles</h3>
        <p className="text-xs text-slate-500 font-mono">Dynamic multi-tenant profiles resolved from public.roles</p>
      </div>

      <form onSubmit={handleCreate} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input
            name="code"
            placeholder="ROLE_CODE (e.g. GRADE_OWNER)"
            required
            className="border text-xs p-1 rounded"
          />
          <input
            name="name"
            placeholder="Display Name (e.g. Grade Owner)"
            required
            className="border text-xs p-1 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={isCreating}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          {isCreating ? 'Provisioning Role...' : 'Create Role'}
        </button>
      </form>

      <div className="pt-4 border-t">
        <h4>Configured Security Boundaries</h4>
        <ul className="text-xs font-mono space-y-1">
          {roles.map((r) => (
            <li key={r.id}>
              - <span className="font-bold">{r.code}</span>: {r.name} {r.isSystem && '[SYSTEM]'}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
