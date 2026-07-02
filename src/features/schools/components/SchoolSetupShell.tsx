/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolTenant, useAcademicYears } from '../hooks/useSchools';

interface Props {
  schoolId: string;
}

/**
 * Structural shell component rendering current multi-tenant integration progress.
 * Intentionally focuses on state orchestration and data flow, not stylistic visual presentation.
 */
export function SchoolSetupShell({ schoolId }: Props): React.ReactElement {
  const { school, isLoading, isError, error, updateSchool, isUpdating } = useSchoolTenant(schoolId);
  const { data: years = [] } = useAcademicYears(schoolId);

  if (isLoading) {
    return <div id="school_setup_loading_shell">Retrieving School Domain Configuration data bounds...</div>;
  }

  if (isError) {
    return (
      <div id="school_setup_error_shell" className="text-red-600">
        Fatal: Failed to load current school context. Trace: {error?.message}
      </div>
    );
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const updatedName = formData.get('schoolName') as string;
    
    await updateSchool({
      name: updatedName,
    });
  };

  return (
    <div id="school_setup_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>School Setup Context Shell</h3>
        <p>Tenant ID: {school?.id}</p>
        <p>Active subdomain route context: {school?.subdomain}</p>
        <p>Onboarding Phase: {school?.onboardingStep}</p>
      </div>

      <form onSubmit={handleUpdate} className="space-y-2">
        <label htmlFor="schoolName" className="block text-xs font-mono">Modify Brand Label:</label>
        <input
          id="schoolName"
          name="schoolName"
          type="text"
          defaultValue={school?.name}
          className="border p-1 text-sm rounded w-full"
        />
        <button
          type="submit"
          disabled={isUpdating}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          {isUpdating ? 'Saving Brand Config...' : 'Update Settings'}
        </button>
      </form>

      <div className="pt-4 border-t">
        <h4>Configured Calendar Eras</h4>
        {years.length === 0 ? (
          <p className="text-xs text-slate-500">No school years configured.</p>
        ) : (
          <ul className="text-xs font-mono space-y-1">
            {years.map((y) => (
              <li key={y.id}>
                - {y.name} ({y.startDate} to {y.endDate}) {y.isCurrent && '[CURRENT]'}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
