/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolAcademics } from '../hooks/useAcademics';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell rendering Academics curricula and grading boundaries.
 */
export function AcademicsModuleShell({ schoolId }: Props): React.ReactElement {
  const { courses, isLoading, isError, error, submitScore, isSubmitting } = useSchoolAcademics(schoolId);

  if (isLoading) {
    return <div id="academics_loading_shell">Retrieving Curricula Course catalog lists from the repository...</div>;
  }

  if (isError) {
    return (
      <div id="academics_error_shell" className="text-red-600">
        Fatal: Failed to load school course configuration bounds. Trace: {error?.message}
      </div>
    );
  }

  const handleScoreSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const scoreVal = parseFloat(formData.get('scoreValue') as string);
    const cId = formData.get('courseId') as string;

    await submitScore({
      studentId: 'st-selected-placeholder',
      courseId: cId,
      score: scoreVal,
      maxScore: 100,
      assessmentType: 'CA_EXAM',
    });
    e.currentTarget.reset();
  };

  return (
    <div id="academics_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Academic Curricula & Classrooms</h3>
        <p className="text-xs text-slate-500 font-mono">Evaluation score entry and compliance pipeline</p>
      </div>

      <div className="pt-2">
        <h4>Assigned Subject/Course List</h4>
        {courses.length === 0 ? (
          <p className="text-xs text-slate-500">No active subjects registered.</p>
        ) : (
          <ul className="text-xs font-mono space-y-1">
            {courses.map((c) => (
              <li key={c.id}>
                - [{c.code}] {c.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={handleScoreSubmit} className="space-y-2 pt-4 border-t">
        <h5 className="text-xs font-bold">Fast Score Dispatch</h5>
        <div className="grid grid-cols-2 gap-2">
          <input
            name="courseId"
            placeholder="Course/Subject ID"
            required
            className="border text-xs p-1 rounded"
          />
          <input
            name="scoreValue"
            type="number"
            placeholder="Achieved Grade (e.g. 88)"
            required
            className="border text-xs p-1 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          {isSubmitting ? 'Securing Score Record...' : 'Secure Grade Record'}
        </button>
      </form>
    </div>
  );
}
