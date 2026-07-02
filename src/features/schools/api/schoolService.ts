/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { SchoolTenant, AcademicYearConfig, AcademicPeriodConfig } from '../types';

/**
 * Service managing enterprise School Setup configuration data pipelines.
 * Communicates with either microservices via apiInstance or directly via supabaseClient with RLS protection.
 */
export class SchoolApiService {
  /**
   * Fetch current school tenant metadata bounds.
   */
  static async getSchoolContext(schoolId: string): Promise<SchoolTenant> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single();
      
      if (!error && data) {
        return this.mapDbToSchool(data);
      }
    }

    // Fallback to HTTP Proxy gateway
    const response = await apiInstance.get<SchoolTenant>(`/schools/${schoolId}`);
    return response.data;
  }

  /**
   * Save / overwrite primary school brand identities.
   */
  static async updateSchoolContext(schoolId: string, payload: Partial<SchoolTenant>): Promise<SchoolTenant> {
    const dbPayload = {
      name: payload.name,
      subdomain: payload.subdomain,
      address: payload.address,
      timezone: payload.timezone,
      currency: payload.currency,
      onboarding_step: payload.onboardingStep,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('schools')
        .update(dbPayload)
        .eq('id', schoolId)
        .select()
        .single();

      if (!error && data) {
        return this.mapDbToSchool(data);
      }
    }

    const response = await apiInstance.put<SchoolTenant>(`/schools/${schoolId}`, payload);
    return response.data;
  }

  /**
   * Fetch configured academic years for the current school tenant space.
   */
  static async fetchAcademicYears(schoolId: string): Promise<AcademicYearConfig[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('academic_years')
        .select('*')
        .eq('school_id', schoolId)
        .order('start_date', { ascending: false });

      if (!error && data) {
        return data.map(item => this.mapDbToYear(item));
      }
    }

    const response = await apiInstance.get<AcademicYearConfig[]>(`/schools/${schoolId}/academic-years`);
    return response.data;
  }

  /**
   * Fetch configured academic periods (terms) for a given academic year.
   */
  static async fetchAcademicPeriods(schoolId: string, academicYearId: string): Promise<AcademicPeriodConfig[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('academic_periods')
        .select('*')
        .eq('school_id', schoolId)
        .eq('academic_year_id', academicYearId)
        .order('start_date', { ascending: true });

      if (!error && data) {
        return data.map(item => this.mapDbToPeriod(item));
      }
    }

    const response = await apiInstance.get<AcademicPeriodConfig[]>(
      `/schools/${schoolId}/years/${academicYearId}/periods`
    );
    return response.data;
  }

  // Database schema snake_case column mapper functions
  private static mapDbToSchool(row: any): SchoolTenant {
    return {
      id: row.id,
      name: row.name,
      subdomain: row.subdomain,
      logoUrl: row.logo_url,
      address: row.address,
      postalCode: row.postal_code,
      phoneNumber: row.phone_number,
      systemEmail: row.system_email,
      timezone: row.timezone || 'UTC',
      currency: row.currency || 'USD',
      onboardingStep: row.onboarding_step || 'IDENTITY',
      registrationCode: row.registration_code,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private static mapDbToYear(row: any): AcademicYearConfig {
    return {
      id: row.id,
      schoolId: row.school_id,
      name: row.name,
      startDate: row.start_date,
      endDate: row.end_date,
      isCurrent: row.is_current,
    };
  }

  private static mapDbToPeriod(row: any): AcademicPeriodConfig {
    return {
      id: row.id,
      schoolId: row.school_id,
      academicYearId: row.academic_year_id,
      name: row.name,
      startDate: row.start_date,
      endDate: row.end_date,
      isCurrent: row.is_current,
    };
  }
}
