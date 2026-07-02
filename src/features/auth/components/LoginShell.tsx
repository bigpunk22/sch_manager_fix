/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePlatform } from '../../../store';
import SupabaseAuthSuite from './SupabaseAuthSuite';

export default function LoginShell() {
  const { currentUser, isLoading } = usePlatform();

  if (isLoading) {
    return <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 text-sm">Loading session...</div>;
  }

  if (currentUser) {
    if (currentUser.role === 'super_admin') {
      return <Navigate to="/saas-dashboard" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden" id="login_shell_page">
      {/* Absolute grid overlay pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:16px_24px] pointer-events-none" />
      
      {/* Decorative ambient color blur elements */}
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 w-full">
        <SupabaseAuthSuite />
      </div>
      
      <div className="text-center text-slate-400 text-[11px] mt-8 relative z-10 select-none font-sans uppercase tracking-widest">
        &copy; {new Date().getFullYear()} Melora Academic. Safe-aligned Multi-Tenant security node.
      </div>
    </div>
  );
}
