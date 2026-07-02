/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePlatform } from '../store';
import { useTenant } from '../hooks/useTenant';
import { dashboardService } from './dashboard/services/dashboardService';
import * as Lucide from 'lucide-react';

/**
 * Beautiful, high-end "Professional Polish" Dashboard Module.
 * Features clean display typography, spacing rhythm, hover states, and clear SaaS indicators.
 */
export default function Dashboard() {
  const { currentUser } = usePlatform();
  const { tenant, currentSubdomainUrl, isEnterprise, isPro } = useTenant();

  const { data: stats, isLoading } = dashboardService.useDashboardStats();

  if (currentUser.permissions.includes('saas.admin') || currentUser.permissions.includes('*')) {
    return <Navigate to="/saas-dashboard" replace />;
  }

  return (
    <div className="space-y-8" id="dashboard_view">
      
      {/* 1. Header Hero with interactive administrative buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Dashboard Workspace
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Overview of your active school SaaS environment and administrative indexes.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-xs select-none">
            Backup Node
          </button>
          <button className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors shadow-xs select-none">
            Register Student
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Row - 4 beautiful visual cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Metric 1 */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          {isLoading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"><Lucide.Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /></div>}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono">
              Enrolled Students
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Lucide.GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">{stats?.enrolledStudentsCount || 0}</div>
          <div className="flex items-center mt-2 text-xs text-emerald-600 font-semibold gap-1">
            <Lucide.ArrowUpRight className="w-3.5 h-3.5" />
            <span>+{stats?.studentGrowth || "0.0"}% vs last term</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          {isLoading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"><Lucide.Loader2 className="w-5 h-5 text-emerald-500 animate-spin" /></div>}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono">
              Live Classrooms
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Lucide.Laptop className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">{stats?.classesCount || 0} / {stats?.maxClassesCapacity || 0}</div>
          <div className="flex items-center mt-2 text-xs text-emerald-600 font-semibold gap-1">
            <Lucide.Activity className="w-3.5 h-3.5" />
            <span>Uptime: 100% active</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          {isLoading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"><Lucide.Loader2 className="w-5 h-5 text-amber-500 animate-spin" /></div>}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono">
              Monthly Invoices
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Lucide.CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">
            ${(stats?.pendingInvoicesSum || 0).toLocaleString()}
          </div>
          <div className="flex items-center mt-2 text-xs text-amber-600 font-semibold gap-1">
            <Lucide.Clock className="w-3.5 h-3.5" />
            <span>{stats?.pendingInvoicesCount || 0} pending validation</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          {isLoading && <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"><Lucide.Loader2 className="w-5 h-5 text-violet-500 animate-spin" /></div>}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 font-mono">
              System SLA Status
            </span>
            <div className="p-2 bg-violet-50 text-violet-600 rounded-lg">
              <Lucide.Cpu className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">{stats?.slaTier || 'Tier-3'}</div>
          <div className="flex items-center mt-2 text-xs text-violet-600 font-semibold gap-1">
            <Lucide.CheckCircle className="w-3.5 h-3.5" />
            <span>{stats?.uptimeTarget || '99.9%'} Network Health</span>
          </div>
        </div>
      </div>

      {/* 3. High Fidelity Bento Grid for SaaS State Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column A: Logistical Services Data Flow */}
        <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h3 className="text-sm font-bold text-slate-800 tracking-tight uppercase font-mono">
              Available SaaS Core Services
            </h3>
            <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase">
              Module Status
            </span>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Lucide.Radio className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 leading-none">SMS Academic Broadcaster Hub</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Broadcasting alerts to parent dashboards</p>
                </div>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-sm font-semibold border ${
                isPro || isEnterprise 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-slate-50 text-slate-400 border-slate-200'
              }`}>
                {isPro || isEnterprise ? 'AVAILABLE' : 'PRO REQUIRED'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lucide.TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 leading-none">Advanced Analytics & Query Pools</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Pre-computed analytics charts and custom reporting</p>
                </div>
              </div>
              <span className={`text-[10px] px-2.5 py-1 rounded-sm font-semibold border ${
                isEnterprise 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-slate-50 text-slate-400 border-slate-200'
              }`}>
                {isEnterprise ? 'AVAILABLE' : 'ENTERPRISE REQUIRED'}
              </span>
            </div>

            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Lucide.Database className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 leading-none">Student Storage Buffer Limits</h4>
                  <p className="text-[10px] text-slate-500 mt-1">Tenant node file buffer and database records limit</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-600 font-medium font-mono">
                {isEnterprise ? 'Unlimited Nodes' : '1,000 Nodes Max'}
              </span>
            </div>
          </div>
        </div>

        {/* Column B: Tenant & Persona Status Logs */}
        <div className="space-y-6">
          
          {/* Active Tenant Node Info */}
          <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 tracking-tight uppercase font-mono mb-3">
              Active Tenant Node Info
            </h3>
            <div className="space-y-3 text-xs leading-relaxed text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-400">Target URL:</span>
                <span className="font-semibold text-slate-900 font-mono text-[10px]">{currentSubdomainUrl}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Active Tenant ID:</span>
                <span className="font-semibold text-slate-900 font-mono text-[11px]">{tenant.id}</span>
              </div>
              <p className="text-slate-500 text-[11px] border-t border-slate-100 pt-3 mt-2">
                The school core is state-synchronous. Use the top navigation header bar to swap profiles for other mock setups.
              </p>
            </div>
          </div>

          {/* Persona Permissions Status */}
          <div className="border border-slate-200 bg-white rounded-xl p-6 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 tracking-tight uppercase font-mono mb-3">
              Interactive RBAC Node
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600">Assigned Session Role:</span>
                <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono font-semibold text-[10px] px-2 py-0.5 rounded uppercase">
                  {currentUser.role}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Verify active menu visibility and route changes by switching identities via the top navigation RBAC security dropdown.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
