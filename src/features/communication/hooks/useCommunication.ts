/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CommunicationApiService } from '../api/communicationService';
import { MessageTemplate, MessageRecord, CommunicationFilters } from '../types';

/**
 * Access hook displaying available, variable-interpolated message templates.
 */
export function useMessageTemplates(schoolId: string) {
  const queryClient = useQueryClient();

  const query = useQuery<MessageTemplate[], Error>({
    queryKey: ['communication', 'templates', schoolId],
    queryFn: () => CommunicationApiService.fetchTemplates(schoolId),
    enabled: !!schoolId,
  });

  const createMutation = useMutation<
    MessageTemplate,
    Error,
    Omit<MessageTemplate, 'id' | 'schoolId' | 'createdAt' | 'updatedAt'>
  >({
    mutationFn: (payload) => CommunicationApiService.createTemplate(schoolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['communication', 'templates', schoolId],
      });
    },
  });

  return {
    templates: query.data || [],
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createTemplate: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
  };
}

/**
 * Access hook displaying communication history with real-time tracking of queued messages.
 */
export function useMessageHistory(schoolId: string, filters: CommunicationFilters = {}) {
  const query = useQuery<MessageRecord[], Error>({
    queryKey: ['communication', 'history', schoolId, filters],
    queryFn: () => CommunicationApiService.fetchMessages(schoolId, filters),
    enabled: !!schoolId,
    refetchInterval: 12000, // Poll queue history every 12 seconds for delivery statuses
  });

  return {
    messages: query.data || [],
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Mutation hook dispatching or scheduling dynamic message targets.
 */
export function useSendMessage(schoolId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    MessageRecord,
    Error,
    Omit<MessageRecord, 'id' | 'schoolId' | 'createdAt' | 'status' | 'sentAt' | 'errorMessage'> & {
      scheduledFor?: string;
    }
  >({
    mutationFn: (payload) => CommunicationApiService.postMessageToQueue(schoolId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['communication', 'history', schoolId],
      });
    },
  });
}

/**
 * Mutation hook cancelling scheduled messages before queue processing occurs.
 */
export function useCancelMessage(schoolId: string) {
  const queryClient = useQueryClient();

  return useMutation<boolean, Error, string>({
    mutationFn: (messageId) => CommunicationApiService.cancelScheduledMessage(schoolId, messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['communication', 'history', schoolId],
      });
    },
  });
}
