/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { usePlatform } from '../store';

/**
 * Main App Shell Layout Container.
 * Dynamically binds responsive drawer overlays, topbars, and outlet scopes.
 * Secures the app shell and guarantees a valid authenticated currentUser is present.
 */
export default function DashboardLayout() {
  const { currentUser, activeTenant } = usePlatform();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // If no user session is present in the container state, redirect to login page immediately
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Intercept and enforce first-time onboarding
  if (activeTenant && activeTenant.isOnboarded !== true) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900" id="sms_dashboard_layout">
      {/* Sidebar - responsive overlays/canvas boundaries */}
      <Sidebar mobileOpen={mobileSidebarOpen} setMobileOpen={setMobileSidebarOpen} />

      {/* Main portal layout viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header setMobileOpen={setMobileSidebarOpen} />

        {/* Dynamic Outlet Main Routing context scroll */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto" id="sms_main_viewport">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
