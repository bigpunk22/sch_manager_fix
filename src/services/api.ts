/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

/**
 * Standard API error normalized shape.
 */
export interface ApiError {
  message: string;
  statusCode: number;
  code?: string;
  details?: unknown;
}

/**
 * Creates and configures a typed Axios instance to target the backend ecosystem.
 * Automatically injects Tenant ID and relative context paths.
 */
export const apiInstance: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

import { supabaseClient } from '../lib/supabase/client';

// Request Interceptor: Injects authentication and multi-tenant telemetry headers.
apiInstance.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    let token = '';
    
    if (supabaseClient) {
      try {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
          token = session.access_token;
        }
      } catch (err) {
        console.warn('Failed to retrieve session for api request interceptor');
      }
    }

    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Standardizes error shapes before they hit query handlers.
apiInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const apiError: ApiError = {
      message: 'An unexpected connection failure occurred.',
      statusCode: 500,
    };

    if (error.response) {
      apiError.statusCode = error.response.status;
      apiError.message = error.response.data?.message || 'Server error occurred.';
      apiError.details = error.response.data;
      apiError.code = error.response.data?.code;
    } else if (error.request) {
      apiError.message = 'No response received from school server portal.';
    }

    console.error(`[API ERROR] - Code: ${apiError.statusCode} | Msg: ${apiError.message}`);
    return Promise.reject(apiError);
  }
);
