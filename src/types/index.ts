/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export * from './website';

/**
 * Interface representing a Multi-Tenant School Instance in the SaaS platform.
 * Supports different school tiers, active statuses, and configurations.
 */
export interface Tenant {
  id: string; // schoolId
  code: string; // 5 alphanumeric-character registration school code
  name: string;
  subdomain: string;
  logoUrl?: string;
  tier: 'basic' | 'pro' | 'enterprise';
  status: 'active' | 'suspended' | 'trial';
  billingState: 'ACTIVE' | 'GRACE' | 'SUSPENDED' | 'OVERDUE';
  createdAt: string;
  isOnboarded?: boolean;
  onboardingStep?: number;
  metadata?: any;
}

/**
 * Interface representing a User of the School Management System.
 * Users belong to a specific tenant and hold school-specific roles.
 */
export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: 'school_admin' | 'admin_secretary' | 'teacher' | 'bursar' | 'clerk' | 'parent' | 'super_admin' | 'student';
  permissions: string[];
}

/**
 * System Module representing a core school vertical.
 * Each vertical has its own permission scope and configuration.
 */
export interface SchoolModule {
  id: string;
  name: string;
  path: string;
  icon: string;
  requiredPermission?: string;
  enabled: boolean;
}

/**
 * Notification interface for user alerts and updates.
 */
export interface Notification {
  id: string;
  tenantId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

/**
 * Sidebar Menu Item configuration supporting nested levels.
 */
export interface MenuItem {
  title: string;
  path: string;
  icon?: string;
  requiredPermission?: string;
  children?: MenuItem[];
}

/**
 * Breadcrumb item definition representing routing state.
 */
export interface BreadcrumbItem {
  label: string;
  path: string;
}
