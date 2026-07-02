/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useSchoolStudents } from '../hooks/useStudents';

interface Props {
  schoolId: string;
}

/**
 * Structural platform shell for managing student enrollment records and queries.
 */
export function StudentModuleShell({ schoolId }: Props): React.ReactElement {
  const { students, isLoading, isError, error, enrollStudent, isEnrolling } = useSchoolStudents(schoolId);

  if (isLoading) {
    return <div id="students_loading_shell">Retrieving Student Registry database catalog...</div>;
  }

  if (isError) {
    return (
      <div id="students_error_shell" className="text-red-600">
        Fatal: Failed to sync with Student Registry. Trace: {error?.message}
      </div>
    );
  }

  const handleEnroll = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const admissionNo = formData.get('admissionNo') as string;

    await enrollStudent({
      firstName,
      lastName,
      admissionNo,
      gender: 'PREFER_NOT_TO_SAY',
      dateOfBirth: '2015-01-01',
      status: 'ACTIVE',
    });
    e.currentTarget.reset();
  };

  return (
    <div id="students_structural_shell" className="border p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h3>Student Admission Control</h3>
        <p className="text-xs text-slate-500 font-mono">Isolated Student Database register pipeline</p>
      </div>

      <form onSubmit={handleEnroll} className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <input
            name="firstName"
            placeholder="First Name"
            required
            className="border text-xs p-1 rounded"
          />
          <input
            name="lastName"
            placeholder="Last Name"
            required
            className="border text-xs p-1 rounded"
          />
          <input
            name="admissionNo"
            placeholder="Admission Number"
            required
            className="border text-xs p-1 rounded"
          />
        </div>
        <button
          type="submit"
          disabled={isEnrolling}
          className="bg-slate-800 text-white text-xs px-3 py-1 rounded"
        >
          {isEnrolling ? 'Processing Enrollment...' : 'Enroll Student'}
        </button>
      </form>

      <div className="pt-4 border-t">
        <h4>Recent Admissions Registry</h4>
        {students.length === 0 ? (
          <p className="text-xs text-slate-500">No students currently enrolled.</p>
        ) : (
          <ul className="text-xs font-mono space-y-1">
            {students.map((st) => (
              <li key={st.id}>
                - [{st.admissionNo}] {st.firstName} {st.lastName} ({st.status})
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
