/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { ProtectedRoute, PERMISSIONS } from '../permissions';
import BillingGuard from '../guards/BillingGuard';

import LandingShell from '../features/auth/components/LandingShell';
import LoginShell from '../features/auth/components/LoginShell';
import OnboardingWizard from '../modules/onboarding/OnboardingWizard';

// View lazy replacements for full state safety
import Dashboard from '../modules/Dashboard';
import SchoolSetup from '../modules/SchoolSetup';
import WebsiteBuilder from '../modules/WebsiteBuilder';
import SchoolPublicPortal from '../modules/website-builder/SchoolPublicPortal';
import People from '../modules/People';
import Academics from '../modules/Academics';
import Finance from '../modules/Finance';
import External from '../modules/External';
import Reports from '../modules/Reports';
import SaaSAdminDashboard from '../modules/super-admin/dashboard/DashboardPage';
import BillingCenter from '../modules/super-admin/billing/BillingCenter';

import { SuperAdminRoute } from '../permissions/SuperAdminRoute';

/**
 * Platform Routing Engine with fine-grained route protection.
 * Secures individual school system workspaces using string-based permissions.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Root Landing Gateway */}
      <Route path="/" element={<LandingShell />} />

      {/* Login Credentials Checkpoint */}
      <Route path="/login" element={<LoginShell />} />

      {/* App Onboarding */}
      <Route path="/onboarding" element={<OnboardingWizard />} />

      {/* Publicly visible school visitor portal */}
      <Route path="/school/:tenantId" element={<SchoolPublicPortal />} />

      {/* Main SaaS Frame shell matching all modules with individual route protection */}
      <Route element={<DashboardLayout />}>
        
        {/* Global SaaS Admin Component */}
        <Route path="/saas-dashboard" element={<SuperAdminRoute><SaaSAdminDashboard /></SuperAdminRoute>} />
        <Route path="/saas-billing" element={<SuperAdminRoute><BillingCenter /></SuperAdminRoute>} />

        {/* Dashboard node protection */}
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.DASHBOARD_VIEW}>
              <BillingGuard>
                <Dashboard />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        
        {/* School Setup Module & Subpaths */}
        <Route 
          path="/school-setup" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.SCHOOL_VIEW}>
              <BillingGuard>
                <SchoolSetup />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/school-setup/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.SCHOOL_VIEW}>
              <BillingGuard>
                <SchoolSetup />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

        {/* Website Builder Module */}
        <Route 
          path="/website-builder" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.SCHOOL_VIEW}>
              <BillingGuard>
                <WebsiteBuilder />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

        {/* People Directories Module & Subpaths */}
        <Route 
          path="/people" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.STUDENTS_VIEW}>
              <BillingGuard>
                <People />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/people/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.STUDENTS_VIEW}>
              <BillingGuard>
                <People />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

        {/* Academics & Grading Module & Subpaths */}
        <Route 
          path="/academics" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.SCORES_VIEW}>
              <BillingGuard>
                <Academics />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/academics/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.SCORES_VIEW}>
              <BillingGuard>
                <Academics />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

        {/* Financial Ledgers Module & Subpaths 
            - Note: NO BillingGuard here. Billing must remain accessible when SUSPENDED 
        */}
        <Route 
          path="/finance" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.FINANCE_VIEW}>
              <Finance />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/finance/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.FINANCE_VIEW}>
              <Finance />
            </ProtectedRoute>
          } 
        />

        {/* External Hub Module & Subpaths */}
        <Route 
          path="/external" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.COMMUNICATION_VIEW}>
              <BillingGuard>
                <External />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/external/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.COMMUNICATION_VIEW}>
              <BillingGuard>
                <External />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

        {/* Reports & Analytics Modules & Subpaths */}
        <Route 
          path="/reports" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.REPORTS_VIEW}>
              <BillingGuard>
                <Reports />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/reports/*" 
          element={
            <ProtectedRoute requiredPermission={PERMISSIONS.REPORTS_VIEW}>
              <BillingGuard>
                <Reports />
              </BillingGuard>
            </ProtectedRoute>
          } 
        />

      </Route>

      {/* Universal 404 Fallback Gate */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
