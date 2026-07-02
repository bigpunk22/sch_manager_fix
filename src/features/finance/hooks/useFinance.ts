/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FinanceApiService } from '../api/financeService';
import { DbInvoice, DbReceipt } from '../types';

/**
 * Access hook displaying student invoices rosters.
 */
export function useSchoolFinance(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<DbInvoice[], Error>({
    queryKey: ['finance', 'invoices', schoolId],
    queryFn: () => FinanceApiService.fetchInvoices(schoolId),
    enabled: !!schoolId,
  });

  const paymentMutation = useMutation<DbReceipt, Error, Omit<DbReceipt, 'id' | 'createdAt' | 'schoolId'>>({
    mutationFn: (payload) => FinanceApiService.makePayment(schoolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'invoices', schoolId] });
    },
  });

  return {
    invoices: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    makePayment: paymentMutation.mutateAsync,
    isPaying: paymentMutation.isPending,
  };
}
