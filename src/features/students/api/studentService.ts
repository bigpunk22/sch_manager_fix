/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { DbStudent } from '../types';

/**
 * Service managing student admissions, registers, and directories.
 */
export class StudentApiService {
  /**
   * Fetch active students list configured under the school context with full RLS protection.
   */
  static async fetchStudents(schoolId: string): Promise<DbStudent[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('students')
        .select('*')
        .eq('school_id', schoolId);

      if (!error && data) {
        return data.map(item => this.mapDbToStudent(item));
      }
    }

    const response = await apiInstance.get<DbStudent[]>(`/schools/${schoolId}/students`);
    return response.data;
  }

  /**
   * Admit / enroll a new student into the active tenant database index.
   */
  static async enrollStudent(schoolId: string, payload: Omit<DbStudent, 'id' | 'schoolId'>): Promise<DbStudent> {
    const dbPayload = {
      school_id: schoolId,
      first_name: payload.firstName,
      last_name: payload.lastName,
      gender: payload.gender,
      date_of_birth: payload.dateOfBirth,
      admission_no: payload.admissionNo,
      roll_no: payload.rollNo,
      status: payload.status,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('students')
        .insert(dbPayload)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToStudent(data);
      }
    }

    const response = await apiInstance.post<DbStudent>(`/schools/${schoolId}/students`, payload);
    return response.data;
  }

  private static mapDbToStudent(row: any): DbStudent {
    return {
      id: row.id,
      schoolId: row.school_id,
      firstName: row.first_name,
      lastName: row.last_name,
      gender: row.gender,
      dateOfBirth: row.date_of_birth,
      admissionNo: row.admission_no,
      rollNo: row.roll_no,
      status: row.status || 'ACTIVE',
    };
  }
}
