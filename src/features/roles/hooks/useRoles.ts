/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RolesApiService } from '../api/rolesService';
import { AppRole, UserRoleAssignment } from '../types';

/**
 * Hook to retrieve dynamic tenant role structures.
 */
export function useTenantRoles(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<AppRole[], Error>({
    queryKey: ['roles', 'tenantList', schoolId],
    queryFn: () => RolesApiService.fetchRoles(schoolId),
    enabled: !!schoolId,
  });

  const createMutation = useMutation<AppRole, Error, Omit<Partial<AppRole>, 'id' | 'schoolId'>>({
    mutationFn: (payload) => RolesApiService.createRole(schoolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles', 'tenantList', schoolId] });
    },
  });

  const assignmentMutation = useMutation<boolean, Error, UserRoleAssignment>({
    mutationFn: (assignment) => RolesApiService.assignUserRole(assignment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  return {
    roles: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    createRole: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    assignUserRole: assignmentMutation.mutateAsync,
    isAssigning: assignmentMutation.isPending,
  };
}
