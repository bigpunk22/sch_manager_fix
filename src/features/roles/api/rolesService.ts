/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { AppRole, UserRoleAssignment } from '../types';

/**
 * Service orchestrating Dynamic Database-driven Authorization, Roles, and Permission assignments.
 */
export class RolesApiService {
  /**
   * Fetch all roles configured under the current tenant school ID.
   */
  static async fetchRoles(schoolId: string): Promise<AppRole[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('roles')
        .select('*')
        .eq('school_id', schoolId);

      if (!error && data) {
        return data.map(item => this.mapDbToRole(item));
      }
    }

    const response = await apiInstance.get<AppRole[]>(`/schools/${schoolId}/roles`);
    return response.data;
  }

  /**
   * Create a custom dynamically configured security role.
   */
  static async createRole(schoolId: string, payload: Omit<Partial<AppRole>, 'id' | 'schoolId'>): Promise<AppRole> {
    const dbPayload = {
      school_id: schoolId,
      code: payload.code,
      name: payload.name,
      description: payload.description,
      is_system: false,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('roles')
        .insert(dbPayload)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToRole(data);
      }
    }

    const response = await apiInstance.post<AppRole>(`/schools/${schoolId}/roles`, payload);
    return response.data;
  }

  /**
   * Assign a user to a specific dynamic role.
   */
  static async assignUserRole(assignment: UserRoleAssignment): Promise<boolean> {
    if (supabaseClient) {
      const { error } = await supabaseClient
        .from('user_roles')
        .insert({
          user_id: assignment.userId,
          role_id: assignment.roleId,
        });

      return !error;
    }

    const response = await apiInstance.post<{ success: boolean }>('/roles/assignments', assignment);
    return response.data.success;
  }

  private static mapDbToRole(row: any): AppRole {
    return {
      id: row.id,
      schoolId: row.school_id,
      code: row.code,
      name: row.name,
      description: row.description,
      isSystem: row.is_system || false,
      createdAt: row.created_at,
    };
  }
}
