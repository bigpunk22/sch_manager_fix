/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StudentApiService } from '../api/studentService';
import { DbStudent } from '../types';

/**
 * Hook displaying and mutating Student Admission rosters under tenant boundaries.
 */
export function useSchoolStudents(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<DbStudent[], Error>({
    queryKey: ['students', 'list', schoolId],
    queryFn: () => StudentApiService.fetchStudents(schoolId),
    enabled: !!schoolId,
  });

  const enrollMutation = useMutation<DbStudent, Error, Omit<DbStudent, 'id' | 'schoolId'>>({
    mutationFn: (payload) => StudentApiService.enrollStudent(schoolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students', 'list', schoolId] });
    },
  });

  return {
    students: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    enrollStudent: enrollMutation.mutateAsync,
    isEnrolling: enrollMutation.isPending,
  };
}
