/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { SaaSBillingPlan } from '../types';

/**
 * Service managing SaaS client subscription boundaries and tier clearances.
 */
export class BillingApiService {
  /**
   * Fetch subscription profile for the current tenant.
   */
  static async fetchBillingPlan(schoolId: string): Promise<SaaSBillingPlan> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('subscriptions')
        .select('*')
        .eq('school_id', schoolId)
        .maybeSingle();

      if (!error && data) {
        return this.mapDbToPlan(data);
      }
    }

    const response = await apiInstance.get<SaaSBillingPlan>(`/billing/schools/${schoolId}`);
    return response.data;
  }

  /**
   * Modify tier clearance bounds (e.g. upgrades/downgrades authorized by Tenant admin).
   */
  static async changeSaaSTier(schoolId: string, tier: 'BASIC' | 'GROWTH' | 'ENTERPRISE'): Promise<SaaSBillingPlan> {
    if (!schoolId) {
      throw new Error('Validation Failed: schoolId is required.');
    }
    if (!tier || !['BASIC', 'GROWTH', 'ENTERPRISE'].includes(tier)) {
      throw new Error('Validation Failed: A valid SaaS tier must be selected.');
    }

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .rpc('change_saas_tier', {
          p_school_id: schoolId,
          p_tier: tier
        });

      if (error) {
        console.error('[BillingApiService] RPC subscription tier change error:', error);
        throw new Error(`Failed to change subscription tier: ${error.message}`);
      }

      if (data) {
        return this.mapDbToPlan(data);
      }
    }

    const response = await apiInstance.put<SaaSBillingPlan>(`/billing/schools/${schoolId}/tier`, { tier });
    return response.data;
  }

  private static mapDbToPlan(row: any): SaaSBillingPlan {
    const tierRaw = row.plan_name;
    const tierMapped: SaaSBillingPlan['tier'] = 
      tierRaw === 'starter' ? 'BASIC' : 
      tierRaw === 'grow' ? 'GROWTH' : 'ENTERPRISE';

    const statusRaw = row.status;
    const statusMapped: SaaSBillingPlan['status'] = 
      (statusRaw === 'active' || statusRaw === 'trial') ? 'ACTIVE' : 
      statusRaw === 'past_due' ? 'PAST_DUE' : 'SUSPENDED';

    return {
      schoolId: row.school_id,
      tier: tierMapped,
      status: statusMapped,
      periodEndsAt: row.end_date,
      trialEndsAt: statusRaw === 'trial' ? row.end_date : undefined,
    };
  }
}
