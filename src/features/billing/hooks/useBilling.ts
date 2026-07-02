/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BillingApiService } from '../api/billingService';
import { SaaSBillingPlan } from '../types';

/**
 * Access hook displaying subscription metadata.
 */
export function useSchoolBilling(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<SaaSBillingPlan, Error>({
    queryKey: ['billing', 'plan', schoolId],
    queryFn: () => BillingApiService.fetchBillingPlan(schoolId),
    enabled: !!schoolId,
  });

  const tierMutation = useMutation<SaaSBillingPlan, Error, 'BASIC' | 'GROWTH' | 'ENTERPRISE'>({
    mutationFn: (tier) => BillingApiService.changeSaaSTier(schoolId, tier),
    onSuccess: (data) => {
      queryClient.setQueryData(['billing', 'plan', schoolId], data);
    },
  });

  return {
    plan: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    changeTier: tierMutation.mutateAsync,
    isChangingTier: tierMutation.isPending,
  };
}
