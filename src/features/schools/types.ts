/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Interface representing the primary school tenant configuration.
 */
export interface SchoolTenant {
  id: string; // Tenant primary UUID
  name: string; // User-facing school name
  subdomain: string; // Dynamic DNS code routing space
  logoUrl?: string; // Brand vector target
  address?: string; // Geographic anchor
  postalCode?: string; // Postal registration identifier
  phoneNumber?: string; // Legal telecom channel
  systemEmail?: string; // Core compliance inbound route
  timezone: string; // System-wide timezone fallback
  currency: string; // Billing monetary standard (e.g. USD, EUR, GHS)
  onboardingStep: 'IDENTITY' | 'ACADEMIC_YEARS' | 'ACADEMIC_PERIODS' | 'GRADING' | 'ASSESSMENTS' | 'COMPLETED';
  registrationCode: string; // Verification token
  createdAt: string;
  updatedAt: string;
}

/**
 * Academic Year definition.
 */
export interface AcademicYearConfig {
  id: string;
  schoolId: string;
  name: string; // e.g. "2025/2026 Academic Season"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

/**
 * Academic Period / Term configuration.
 */
export interface AcademicPeriodConfig {
  id: string;
  schoolId: string;
  academicYearId: string;
  name: string; // e.g. "First Term" or "Semester A"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}
