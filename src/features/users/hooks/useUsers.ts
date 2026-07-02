/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UsersApiService } from '../api/usersService';
import { DbUser } from '../types';

/**
 * Hook displaying and orchestrating User List arrays bounded by tenant context.
 */
export function useSchoolUsers(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<DbUser[], Error>({
    queryKey: ['users', 'tenantList', schoolId],
    queryFn: () => UsersApiService.fetchUsers(schoolId),
    enabled: !!schoolId,
  });

  const updateMutation = useMutation<DbUser, Error, { userId: string; payload: Partial<DbUser> }>({
    mutationFn: ({ userId, payload }) => UsersApiService.updateUser(schoolId, userId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'tenantList', schoolId] });
    },
  });

  return {
    users: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    updateUser: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  };
}
