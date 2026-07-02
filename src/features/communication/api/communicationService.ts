/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import {
  MessageTemplate,
  MessageRecord,
  DeliveryLog,
  CommunicationFilters,
  CommunicationChannel,
  RecipientGroup,
  DeliveryStatus,
} from '../types';

/**
 * Service orchestrating communications: templates, queues, history, and delivery logs.
 */
export class CommunicationApiService {
  /**
   * Fetches reusable templates mapped to the active school tenant.
   */
  static async fetchTemplates(schoolId: string): Promise<MessageTemplate[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('communication_templates')
        .select('*')
        .eq('school_id', schoolId)
        .order('name', { ascending: true });

      if (!error && data) {
        return data.map((item) => this.mapDbToTemplate(item));
      }
    }

    const response = await apiInstance.get<MessageTemplate[]>(`/schools/${schoolId}/communication/templates`);
    return response.data;
  }

  /**
   * Registers a new parameterized template under a school's tenant space.
   */
  static async createTemplate(
    schoolId: string,
    payload: Omit<MessageTemplate, 'id' | 'schoolId' | 'createdAt' | 'updatedAt'>
  ): Promise<MessageTemplate> {
    const dbPayload = {
      school_id: schoolId,
      name: payload.name,
      channel: payload.channel,
      subject: payload.subject,
      body: payload.body,
      variables: payload.variables,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('communication_templates')
        .insert(dbPayload)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToTemplate(data);
      }
    }

    const response = await apiInstance.post<MessageTemplate>(
      `/schools/${schoolId}/communication/templates`,
      payload
    );
    return response.data;
  }

  /**
   * Retrieves chronological logs representing dispatched or pending communications.
   */
  static async fetchMessages(schoolId: string, filters: CommunicationFilters = {}): Promise<MessageRecord[]> {
    if (supabaseClient) {
      let query = supabaseClient.from('communication_history').select('*').eq('school_id', schoolId);

      if (filters.channel) {
        query = query.eq('channel', filters.channel);
      }
      if (filters.group) {
        query = query.eq('recipient_group', filters.group);
      }
      if (filters.status) {
        query = query.eq('status', filters.status);
      }
      if (filters.templateId) {
        query = query.eq('template_id', filters.templateId);
      }

      // Order by descending create date (most recent first)
      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;
      if (!error && data) {
        return data.map((item) => this.mapDbToMessage(item));
      }
    }

    const response = await apiInstance.get<MessageRecord[]>(`/schools/${schoolId}/communication/history`, {
      params: filters,
    });
    return response.data;
  }

  /**
   * Submits a message to the distribution queue (either immediately or scheduled for the future).
   */
  static async postMessageToQueue(
    schoolId: string,
    payload: Omit<MessageRecord, 'id' | 'schoolId' | 'createdAt' | 'status' | 'sentAt' | 'errorMessage'> & {
      scheduledFor?: string;
    }
  ): Promise<MessageRecord> {
    // Determine initially appropriate status based on schedule parameters
    const initialStatus = payload.scheduledFor ? DeliveryStatus.SCHEDULED : DeliveryStatus.QUEUED;

    const dbPayload = {
      school_id: schoolId,
      template_id: payload.templateId,
      sender_id: payload.senderId,
      recipient_id: payload.recipientId,
      recipient_group: payload.recipientGroup,
      channel: payload.channel,
      subject: payload.subject,
      body: payload.body,
      status: initialStatus,
      scheduled_for: payload.scheduledFor,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('communication_history')
        .insert(dbPayload)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToMessage(data);
      }
    }

    const response = await apiInstance.post<MessageRecord>(
      `/schools/${schoolId}/communication/dispatch`,
      payload
    );
    return response.data;
  }

  /**
   * Cancels/deletes a scheduled transmission before it reaches processing state.
   */
  static async cancelScheduledMessage(schoolId: string, messageId: string): Promise<boolean> {
    if (supabaseClient) {
      const { error } = await supabaseClient
        .from('communication_history')
        .delete()
        .eq('school_id', schoolId)
        .eq('id', messageId)
        .eq('status', DeliveryStatus.SCHEDULED);

      return !error;
    }

    const response = await apiInstance.delete<{ success: boolean }>(
      `/schools/${schoolId}/communication/messages/${messageId}/cancel`
    );
    return response.data.success;
  }

  /**
   * Historical audit detailing low-level delivery ticks and gateway statuses.
   */
  static async fetchDeliveryLogs(messageId: string): Promise<DeliveryLog[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('communication_delivery_logs')
        .select('*')
        .eq('message_id', messageId)
        .order('executed_at', { ascending: true });

      if (!error && data) {
        return data.map((item) => this.mapDbToDeliveryLog(item));
      }
    }

    const response = await apiInstance.get<DeliveryLog[]>(`/communication/messages/${messageId}/delivery-logs`);
    return response.data;
  }

  // Database to Public Interfaces Snake-Case Translators
  private static mapDbToTemplate(row: any): MessageTemplate {
    return {
      id: row.id,
      schoolId: row.school_id,
      name: row.name,
      channel: row.channel as CommunicationChannel,
      subject: row.subject,
      body: row.body,
      variables: row.variables || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private static mapDbToMessage(row: any): MessageRecord {
    return {
      id: row.id,
      schoolId: row.school_id,
      templateId: row.template_id,
      senderId: row.sender_id,
      recipientId: row.recipient_id,
      recipientGroup: row.recipient_group as RecipientGroup,
      channel: row.channel as CommunicationChannel,
      subject: row.subject,
      body: row.body,
      status: row.status as DeliveryStatus,
      scheduledFor: row.scheduled_for,
      sentAt: row.sent_at,
      errorMessage: row.error_message,
      createdAt: row.created_at,
    };
  }

  private static mapDbToDeliveryLog(row: any): DeliveryLog {
    return {
      id: row.id,
      messageId: row.message_id,
      attemptCount: row.attempt_count || 1,
      status: row.status as DeliveryStatus,
      gatewayResponse: row.gateway_response,
      executedAt: row.executed_at,
    };
  }
}
