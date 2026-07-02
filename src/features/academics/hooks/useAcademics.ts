/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AcademicApiService } from '../api/academicService';
import { Course, EvaluationScore } from '../types';

/**
 * Access hook displaying student course indexes.
 */
export function useSchoolAcademics(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<Course[], Error>({
    queryKey: ['academics', 'courses', schoolId],
    queryFn: () => AcademicApiService.fetchCourses(schoolId),
    enabled: !!schoolId,
  });

  const scoreMutation = useMutation<EvaluationScore, Error, Omit<EvaluationScore, 'id' | 'schoolId'>>({
    mutationFn: (score) => AcademicApiService.submitEvaluationScore(schoolId, score),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academics', 'scores', schoolId] });
    },
  });

  return {
    courses: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    submitScore: scoreMutation.mutateAsync,
    isSubmitting: scoreMutation.isPending,
  };
}
