/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';

type PreviewTab = 'registrar' | 'bursar' | 'provisioning';

/**
 * Structural shell for the Melora SaaS landing page.
 * Redesigned to be highly polished, mature, and catchy for educational institutions,
 * featuring interactive mockups, high-end copy, and crisp layouts.
 */
export default function LandingShell() {
  const { currentUser } = usePlatform();
  const [activeTab, setActiveTab] = useState<PreviewTab>('registrar');

  // Redirect to dashboard immediately if the user already holds a valid active session
  if (currentUser) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="landing_shell_container">
      {/* Navigation Header */}
      <header className="border-b border-slate-200/60 bg-white/85 backdrop-blur-md h-16 flex items-center justify-between px-6 md:px-12 sticky top-0 z-50">
        <div className="flex items-center gap-2.5">
          <img
            src="/src/assets/images/melora_black_sheep_logo_1780267573212.png"
            alt="Melora Logo"
            className="w-7 h-7 rounded-md object-cover select-none border border-slate-200"
            referrerPolicy="no-referrer"
          />
          <span className="font-bold text-slate-900 text-sm tracking-tight font-sans">Melora</span>
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-semibold px-2 py-0.5 bg-slate-100 rounded">
            SaaS
          </span>
        </div>
        
        <nav className="flex items-center gap-6">
          <Link 
            to="/login" 
            className="text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors"
          >
            Access Portal
          </Link>
          <Link 
            to="/login" 
            className="text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-all px-4 py-2 rounded-lg"
          >
            Sign In
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-12 md:pt-20 md:pb-16 bg-white border-b border-slate-200/50">
        <div className="max-w-5xl mx-auto px-6 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100/60 text-indigo-700 text-[10px] font-mono font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
            Academic Infrastructure Engine
          </div>
          
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12] max-w-3xl mx-auto font-sans">
            SaaS administration tailored for <br className="hidden sm:inline" />
            prestigious educational institutions.
          </h1>
          
          <p className="text-xs md:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
            Melora coordinate student records, role-based controls, grade transcripts, and automated tuition schedules into a unified multi-tenant environment.
          </p>
          
          <div className="pt-4 flex flex-col sm:flex-row justify-center items-center gap-3">
            <Link 
              to="/login" 
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-all"
            >
              Access System Portal <Lucide.ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Dynamic Interactive App Preview - Human Coded Component */}
        <div className="max-w-5xl mx-auto px-6 mt-12 md:mt-16">
          <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
            {/* Window Topbar */}
            <div className="h-12 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-800"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-800"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-800"></span>
                <span className="text-[11px] font-mono text-slate-500 ml-4">app.melora.cloud/dashboard</span>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setActiveTab('registrar')}
                  className={`text-xs px-3 py-1 rounded font-medium transition-all ${activeTab === 'registrar' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-250'}`}
                >
                  Registrar Console
                </button>
                <button 
                  onClick={() => setActiveTab('bursar')}
                  className={`text-xs px-3 py-1 rounded font-medium transition-all ${activeTab === 'bursar' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-250'}`}
                >
                  Bursar Ledger
                </button>
                <button 
                  onClick={() => setActiveTab('provisioning')}
                  className={`text-xs px-3 py-1 rounded font-medium transition-all ${activeTab === 'provisioning' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-250'}`}
                >
                  Workspace Gate
                </button>
              </div>
            </div>

            {/* Simulated Live View Layout */}
            <div className="p-6 text-slate-300 font-sans min-h-[300px] flex flex-col justify-between">
              {activeTab === 'registrar' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="text-xs font-bold font-mono uppercase text-indigo-400 tracking-wider">Academic Registrar Matrix</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">Continuous Enrollment Rosters & Finalized Grading</p>
                    </div>
                    <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-900">
                      Roster: 1,420 Enrolled
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                      <div className="text-[10px] font-mono text-slate-500 uppercase">Upper-Class Ledger</div>
                      <div className="text-lg font-bold mt-1 text-white">Greenwood Prep</div>
                      <div className="text-[11px] text-slate-400 mt-2 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active (Standard Term A)
                      </div>
                    </div>
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                      <div className="text-[10px] font-mono text-slate-500 uppercase">Rosters Audit</div>
                      <div className="text-lg font-bold mt-1 text-white">99.4% Verified</div>
                      <p className="text-[11px] text-slate-400 mt-2">No pending grade appeals reports.</p>
                    </div>
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                      <div className="text-[10px] font-mono text-slate-500 uppercase">Active Courses</div>
                      <div className="text-lg font-bold mt-1 text-white">48 Departments</div>
                      <p className="text-[11px] text-slate-400 mt-2">AP Biology, Calculus, Studio Art.</p>
                    </div>
                  </div>

                  {/* Sample Row Visual Code */}
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-[10px] space-y-1.5 text-slate-400">
                    <div className="flex justify-between text-slate-500 border-b border-slate-850 pb-1 font-bold">
                      <span>STUDENT REFERENCE</span>
                      <span>ACTIVE TERM EXAMS</span>
                      <span>GRADE COMPLIANCE</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white">Marcus Vance (ID: #0524)</span>
                      <span>96.4% / AP Calculus</span>
                      <span className="text-emerald-400">Honors (Letter A)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white">Elena Rostova (ID: #1198)</span>
                      <span>92.1% / European History</span>
                      <span className="text-emerald-400">Honors (Letter A)</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'bursar' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="text-xs font-bold font-mono uppercase text-emerald-400 tracking-wider">Tuition & Financial Bursary Ledger</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">Automated Term-Based Invoicing & Compliance Gates</p>
                    </div>
                    <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded border border-emerald-900">
                      Audited (Europe GAAP)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
                      <h5 className="text-[11px] font-bold text-white uppercase tracking-wider">Automated Enforcement Engine</h5>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Continuous active billing scripts track tenant accounts against payment states. Unsettled balance triggers dynamic system-level limits on student portal permissions automatically.
                      </p>
                    </div>
                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
                      <h5 className="text-[11px] font-bold text-white uppercase tracking-wider">Ledger Reconciliation</h5>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Reconcile tuition receipts, activity-fee sheets and academic grants inside a multi-tenant double-entry register that guarantees strict tabular isolation.
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800 flex items-center justify-between text-[11px] font-mono">
                    <div className="flex items-center gap-2">
                      <Lucide.ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Financial Guard status: Secure</span>
                    </div>
                    <span className="text-emerald-400 font-bold">$124,550 Paid this Term</span>
                  </div>
                </div>
              )}

              {activeTab === 'provisioning' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="text-xs font-bold font-mono uppercase text-amber-400 tracking-wider">Workspace Node Gateway</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">Tenant Isolation Boundaries & Operator Profiles</p>
                    </div>
                    <span className="text-[10px] font-mono bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-900">
                      Active Sandbox Node
                    </span>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs text-slate-350 leading-relaxed">
                      Melora provides distinct entry vectors for school workspaces. The login gate accepts school codes, and instantly provisions isolated caches for secure administrative sessions.
                    </p>
                    
                    <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 text-[11px] space-y-2">
                      <p className="text-white font-semibold">Simulated Pre-configured Roles:</p>
                      <ul className="grid grid-cols-2 gap-2 text-slate-400 font-mono text-[10px]">
                        <li className="flex items-center gap-1.5">• <span className="text-white">School Admin:</span> High-level controls</li>
                        <li className="flex items-center gap-1.5">• <span className="text-white">Bursar Clerk:</span> Finance nodes</li>
                        <li className="flex items-center gap-1.5">• <span className="text-white">Teacher:</span> Gradebook access</li>
                        <li className="flex items-center gap-1.5">• <span className="text-white">Office Staff:</span> General rosters</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Window Footer Detail */}
              <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                <span>Core Melora Node Sandbox v1.0.0</span>
                <span>Ready for Client Verification</span>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle grid accent background */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-50 to-transparent pointer-events-none" />
      </section>

      {/* Main Feature Exploration Section */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 md:py-16 space-y-16">
        
        {/* Core Administrative Modules Explained */}
        <section className="space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight font-sans">
              Rigorous school management workflows as a service.
            </h2>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              We replace unstable sheets and scattered databases with a single software partition designed for strict regulatory compliance, clear accounting, and accurate grading schemas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Division 1 */}
            <div className="space-y-3">
              <div className="h-1 bg-indigo-600 w-12 rounded"></div>
              <h3 className="text-sm font-bold text-slate-900">Curriculum & Grade Ledgering</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Empower educators with clear, fast interfaces to assign weights, log test scores, and monitor final grade margins. Students and parents receive transparent, precise updates instantly.
              </p>
            </div>

            {/* Division 2 */}
            <div className="space-y-3">
              <div className="h-1 bg-emerald-600 w-12 rounded"></div>
              <h3 className="text-sm font-bold text-slate-900">Tuition, Grants, and Bursaries</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Consolidate complex scholastic billing structures into automated billing cycles. Apply customized discount terms to scholarship recipients or multi-sibling families in seconds.
              </p>
            </div>

            {/* Division 3 */}
            <div className="space-y-3">
              <div className="h-1 bg-slate-800 w-12 rounded"></div>
              <h3 className="text-sm font-bold text-slate-900">Multi-Space Tenant Isolation</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Melora guarantees state-level separation. Each school runs in its own logical compartment, ensuring absolute security, separate file directories, and zero cross-leakage.
              </p>
            </div>
          </div>
        </section>

        {/* Detailed Administrative Pillars Row */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-8 space-y-8">
          <div className="flex flex-col md:flex-row justify-between gap-6">
            <div className="space-y-3 max-w-md">
              <span className="text-[10px] font-mono text-indigo-600 uppercase font-bold tracking-wider">Operator Experience</span>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight leading-none">Complete Control Plane for School Managers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Melora provides institutional leaders with complete overview capabilities. Oversee independent school branches, monitor total enrolled rosters, verify current academic records, and track billing states.
              </p>
            </div>
            
            <div className="space-y-4 max-w-md text-xs text-slate-600">
              <div className="flex items-start gap-3">
                <Lucide.UserCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900">Configured Role Paths</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">Switch workspaces seamlessly by acting under predefined access profiles for quick validation.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lucide.Activity className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900">Automatic Status Gates</h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">Suspended tenant checks execute continuously across academic and file management nodes to enforce active billing.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean Call To Action */}
        <section className="text-center py-8 space-y-4">
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">Ready to access the Melora platform?</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Log in with your administrator pre-configured tenant credentials and start managing your school space environment.
          </p>
          <div className="pt-2">
            <Link 
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-all"
            >
              Access System Portal <Lucide.ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

      </main>

      {/* Structured Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white h-14 flex items-center justify-between px-6 md:px-12 text-[10px] text-slate-400 font-mono">
        <span>© 2026 Melora SaaS Cloud Inc. All Rights Reserved.</span>
        <span>Secure Session Infrastructure: Active</span>
      </footer>
    </div>
  );
}

