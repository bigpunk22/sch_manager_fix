/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SchoolApiService } from '../api/schoolService';
import { SchoolTenant, AcademicYearConfig } from '../types';

/**
 * Access hook to query current active tenant profile details.
 */
export function useSchoolTenant(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<SchoolTenant, Error>({
    queryKey: ['schools', 'tenant', schoolId],
    queryFn: () => SchoolApiService.getSchoolContext(schoolId),
    enabled: !!schoolId,
  });

  const mutation = useMutation<SchoolTenant, Error, Partial<SchoolTenant>>({
    mutationFn: (payload) => SchoolApiService.updateSchoolContext(schoolId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(['schools', 'tenant', schoolId], data);
    },
  });

  return {
    school: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    updateSchool: mutation.mutateAsync,
    isUpdating: mutation.isPending,
  };
}

/**
 * Access hook to query currently configured school year frames.
 */
export function useAcademicYears(schoolId: string) {
  return useQuery<AcademicYearConfig[], Error>({
    queryKey: ['schools', 'academicYears', schoolId],
    queryFn: () => SchoolApiService.fetchAcademicYears(schoolId),
    enabled: !!schoolId,
  });
}
