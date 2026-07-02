/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { DbUser } from '../types';

/**
 * Service managing user directories with clear school-isolated security boundaries.
 */
export class UsersApiService {
  /**
   * Fetch users mapped to the current school tenant space.
   */
  static async fetchUsers(schoolId: string): Promise<DbUser[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('users')
        .select('*')
        .eq('school_id', schoolId);

      if (!error && data) {
        return data.map(item => this.mapDbToUser(item));
      }
    }

    const response = await apiInstance.get<DbUser[]>(`/schools/${schoolId}/users`);
    return response.data;
  }

  /**
   * Update the status / core properties of a user within the school.
   */
  static async updateUser(schoolId: string, userId: string, payload: Partial<DbUser>): Promise<DbUser> {
    const dbPayload = {
      first_name: payload.firstName,
      last_name: payload.lastName,
      status: payload.status,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('users')
        .update(dbPayload)
        .eq('school_id', schoolId)
        .eq('id', userId)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToUser(data);
      }
    }

    const response = await apiInstance.put<DbUser>(`/schools/${schoolId}/users/${userId}`, payload);
    return response.data;
  }

  private static mapDbToUser(row: any): DbUser {
    return {
      id: row.id,
      schoolId: row.school_id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      status: row.status || 'ACTIVE',
      createdAt: row.created_at,
    };
  }
}
