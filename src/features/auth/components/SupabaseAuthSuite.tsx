/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlatform } from '../../../store';
import { SupabaseAuthService, AuthValidationError } from '../api/supabaseAuthService';
import * as Lucide from 'lucide-react';

export default function SupabaseAuthSuite() {
  const navigate = useNavigate();
  const { setCurrentUser, setActiveTenant } = usePlatform();

  // Mode Steering: 'login' or 'register'
  const [mode, setMode] = useState<'login' | 'register'>('login');
  
  // Workspace identifier (e.g. GRN83)
  const [schoolCode, setSchoolCode] = useState('GRN83');
  
  // Registration Profile parameters
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState<'school_admin' | 'teacher' | 'bursar' | 'clerk'>('school_admin');

  // General feedback mechanics
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Google Authentication simulation Dialog states
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [showCustomEmailInput, setShowCustomEmailInput] = useState(false);

  // Clear messages
  const clearMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  /**
   * Triggers the sequence to authorize via Google OAuth
   */
  const handleInitiateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setIsProcessing(true);

    try {
      // Step A: Pre-flight School Workspace Check
      const schoolContext = await SupabaseAuthService.validateSchoolCode(schoolCode);
      
      // Step B: If school is active, launch simulated Google Sign-In Window
      setSuccessMessage(`Workspace code verified: Connected to ${schoolContext.name}`);
      setTimeout(() => {
        setIsProcessing(false);
        setShowGoogleModal(true);
      }, 700);

    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Invalid school workspace code');
      setIsProcessing(false);
    }
  };

  /**
   * Triggers the registration flow
   */
  const handleInitiateRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!firstName.trim() || !lastName.trim() || !registerEmail.trim()) {
      setErrorMessage('Please fill out all registration fields.');
      return;
    }

    setIsProcessing(true);

    try {
      // Step A: Pre-flight School Workspace Check
      const schoolContext = await SupabaseAuthService.validateSchoolCode(schoolCode);
      
      // Step B: Complete Registration using Google identity
      const result = await SupabaseAuthService.registerWithGoogle({
        schoolCode,
        email: registerEmail.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role: selectedRole
      });

      setSuccessMessage('Registration processed! Finalizing alignment with Google Identity...');
      
      setTimeout(() => {
        // Log user sessions in
        setCurrentUser(result.user);
        setActiveTenant(schoolContext);
        setIsProcessing(false);
        navigate('/dashboard');
      }, 1200);

    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Registration failed');
      setIsProcessing(false);
    }
  };

  /**
   * Brokering chosen selector from Google Account simulation
   */
  const handleGoogleAccountSelect = async (chosenEmail: string) => {
    setIsProcessing(true);
    setShowGoogleModal(false);
    clearMessages();

    try {
      const schoolContext = await SupabaseAuthService.validateSchoolCode(schoolCode);
      const result = await SupabaseAuthService.loginWithGoogle(schoolCode, chosenEmail);
      
      setSuccessMessage(`Successfully authenticated as ${result.user.name}`);
      
      setTimeout(() => {
        // Store session parameters globally
        setCurrentUser(result.user);
        setActiveTenant(schoolContext);
        setIsProcessing(false);
        
        if (result.user.role === 'super_admin') {
          navigate('/saas-dashboard');
        } else {
          navigate('/dashboard');
        }
      }, 1000);

    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to finalize session with Google Auth');
      setIsProcessing(false);
    }
  };

  /**
   * Demo Quick Access login bypass helper
   */
  const handleDemoAccess = async (role: 'school_admin' | 'teacher' | 'bursar') => {
    clearMessages();
    setIsProcessing(true);
    const mockEmailMap = {
      school_admin: 'admin@school.edu',
      teacher: 'teacher@school.edu',
      bursar: 'bursar@school.edu'
    };

    try {
      const targetEmail = mockEmailMap[role];
      const schoolContext = await SupabaseAuthService.validateSchoolCode('GRN83');
      const result = await SupabaseAuthService.loginWithGoogle('GRN83', targetEmail);

      setSuccessMessage(`Demo Quick Sign-In: Authenticated as ${result.user.name}`);

      setTimeout(() => {
        setCurrentUser(result.user);
        setActiveTenant(schoolContext);
        setIsProcessing(false);
        navigate('/dashboard');
      }, 800);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Demo login failed');
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto" id="supabase_auth_suite_redesign">
      {/* Primary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden p-8 font-sans">
        
        {/* Banner Logo Title */}
        <div className="text-center space-y-2.5 mb-8">
          <div className="mx-auto w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shadow-xs">
            <Lucide.ShieldCheck className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-sans tracking-tight text-slate-900">
              {mode === 'login' ? 'Access Workspace' : 'Associate Registration'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login' 
                ? 'Sign in securely utilizing Google OAuth Identity broker.' 
                : 'Formulate credential linkage to your scholastic tenant profile.'}
            </p>
          </div>
        </div>

        {/* Global Alert Notifications */}
        {errorMessage && (
          <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-in fade-in duration-200">
            <Lucide.AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="mb-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 animate-in fade-in duration-200">
            <Lucide.CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 animate-pulse text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form 1: Multi-Step login using school code + Google authentication */}
        {mode === 'login' && (
          <form onSubmit={handleInitiateLogin} className="space-y-4">
            <div className="space-y-1.5 animate-in fade-in duration-300">
              <label htmlFor="schoolCode" className="text-xs font-semibold tracking-wide text-slate-700 uppercase flex items-center justify-between">
                <span>School Workspace Code</span>
                <span className="text-[10px] text-indigo-600 font-mono lowercase">Try: GRN83</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lucide.School className="w-4 h-4" />
                </div>
                <input
                  id="schoolCode"
                  type="text"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 pl-10 pr-3 py-2.5 rounded-xl text-slate-800 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold tracking-widest uppercase transition-all"
                  placeholder="e.g. GRN83"
                  maxLength={10}
                  required
                />
              </div>
              <p className="text-[11px] text-slate-450 leading-relaxed pt-0.5">
                Aligns browser contexts to your school's private database partition securely.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl text-xs shadow-md shadow-indigo-600/10 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Lucide.Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Workspace...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-white shrink-0 fill-current" viewBox="0 0 24 24">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.114 4.114a5.86 5.86 0 110-11.72c1.606 0 3.078.614 4.2 1.625l3.14-3.14A9.914 9.914 0 0012.24 2a10 10 0 000 20c5.353 0 9.82-3.864 9.82-10 0-.692-.096-1.354-.23-1.714H12.24z" />
                    </svg>
                    <span>Sign In with Google</span>
                  </>
                )}
              </button>
            </div>

            {/* Registration Switcher */}
            <div className="pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                Not active in school registers yet?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); clearMessages(); }}
                  className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer bg-transparent border-0 p-0"
                >
                  Register Profile
                </button>
              </p>
            </div>
          </form>
        )}

        {/* Form 2: Affiliate profile Register + Google authentication completion */}
        {mode === 'register' && (
          <form onSubmit={handleInitiateRegister} className="space-y-4">
            
            <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-bottom-3 duration-250">
              <div className="space-y-1.5">
                <label htmlFor="firstName" className="text-xs font-semibold text-slate-700 uppercase">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  placeholder="e.g. Jean"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="lastName" className="text-xs font-semibold text-slate-700 uppercase">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  placeholder="e.g. Grey"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 animate-in slide-in-from-bottom-4 duration-250">
              <label htmlFor="registerEmail" className="text-xs font-semibold text-slate-700 uppercase">Google Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lucide.Mail className="w-4 h-4" />
                </div>
                <input
                  id="registerEmail"
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 pl-10 pr-3 py-2.5 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  placeholder="name@gmail.com"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-bottom-5 duration-250">
              <div className="space-y-1.5">
                <label htmlFor="selectedRole" className="text-xs font-semibold text-slate-700 uppercase">Your Position</label>
                <select
                  id="selectedRole"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                >
                  <option value="school_admin">School Admin</option>
                  <option value="teacher">Instructor / Teacher</option>
                  <option value="bursar">Bursar Clerk</option>
                  <option value="clerk">Office / Staff</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="registerSchoolCode" className="text-xs font-semibold text-slate-700 uppercase">School Code</label>
                <input
                  id="registerSchoolCode"
                  type="text"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl text-slate-800 text-xs font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 tracking-wider"
                  placeholder="e.g. GRN83"
                  maxLength={10}
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Lucide.Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Registration...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-white shrink-0 fill-current" viewBox="0 0 24 24">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.114 4.114a5.86 5.86 0 110-11.72c1.606 0 3.078.614 4.2 1.625l3.14-3.14A9.914 9.914 0 0012.24 2a10 10 0 000 20c5.353 0 9.82-3.864 9.82-10 0-.692-.096-1.354-.23-1.714H12.24z" />
                    </svg>
                    <span>Register with Google</span>
                  </>
                )}
              </button>
            </div>

            {/* Login Switcher */}
            <div className="pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                Already hold an affiliate profile?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); clearMessages(); }}
                  className="font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer bg-transparent border-0 p-0"
                >
                  Sign In
                </button>
              </p>
            </div>
          </form>
        )}
      </div>

      {/* Demo Developer Speed-Login Presets (Pre-configured Multi-Tenant Nodes) */}
      <div className="mt-6 bg-slate-100 border border-slate-205 p-4.5 rounded-2xl space-y-3" id="demo_presets_bar">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600 uppercase tracking-widest">
          <Lucide.Info className="w-3.5 h-3.5 text-indigo-500" />
          <span>Demo Speed-Access Profiles (GRN83)</span>
        </div>
        
        <p className="text-[11.5px] text-slate-500 leading-relaxed font-sans">
          Bypass Google forms and instantly sign into Greenwood Prep Academic partition simulated nodes:
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1 font-sans">
          <button
            onClick={() => handleDemoAccess('school_admin')}
            disabled={isProcessing}
            className="px-2 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/50 hover:border-indigo-200 text-indigo-700 rounded-xl text-[10.5px] font-semibold text-center leading-tight transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow-xs"
          >
            <Lucide.UserCheck className="w-4 h-4 text-indigo-600" />
            <span>Admin</span>
          </button>
          <button
            onClick={() => handleDemoAccess('teacher')}
            disabled={isProcessing}
            className="px-2 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/50 hover:border-emerald-200 text-emerald-800 rounded-xl text-[10.5px] font-semibold text-center leading-tight transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow-xs"
          >
            <Lucide.GraduationCap className="w-4 h-4 text-emerald-600" />
            <span>Teacher</span>
          </button>
          <button
            onClick={() => handleDemoAccess('bursar')}
            disabled={isProcessing}
            className="px-2 py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200/50 hover:border-amber-200 text-amber-800 rounded-xl text-[10.5px] font-semibold text-center leading-tight transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow-xs"
          >
            <Lucide.Wallet2 className="w-4 h-4 text-amber-600" />
            <span>Bursar</span>
          </button>
        </div>
      </div>

      {/* ================= SIMULATED GOOGLE ACCOUNT SELECTOR MODAL ================= */}
      {showGoogleModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-250 flex flex-col font-sans">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 text-center space-y-2 relative">
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <Lucide.X className="w-5 h-5" />
              </button>
              
              <div className="flex justify-center">
                {/* Simulated Google Logo */}
                <svg className="w-8 h-8" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.5 0 2.85.51 3.91 1.52l2.92-2.92C17.06 1.94 14.7 1 12 1 7.35 1 3.4 3.65 1.51 7.5l3.61 2.8c.85-2.56 3.25-4.26 6.88-4.26z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.46c-.29 1.48-1.14 2.73-2.4 3.58l3.61 2.8c2.12-1.96 3.82-5.41 3.82-8.54z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.12 10.3c-.25-.75-.4-1.55-.4-2.38s.14-1.63.4-2.38L1.51 4.74C.54 6.7 0 8.85 0 11.12c0 2.22.51 4.34 1.47 6.27l3.65-2.94c-.26-.74-.4-1.54-.4-2.38s.14-1.63.4-2.38L1.51 4.74z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.61-2.8c-1.1.74-2.52 1.19-4.35 1.19-3.63 0-6.03-1.7-6.88-4.26L1.51 17.1c1.89 3.85 5.84 6.4 10.49 6.4z"
                  />
                </svg>
              </div>
              
              <h3 className="font-bold text-slate-900 tracking-tight text-sm">Choose an account</h3>
              <p className="text-xs text-slate-500">to continue to melora.cloud</p>
            </div>

            {/* List of Accounts */}
            <div className="p-4 bg-slate-50 max-h-[280px] overflow-y-auto space-y-1.5 border-b border-slate-100">
              
              {/* Account 1: Admin */}
              <button
                type="button"
                onClick={() => handleGoogleAccountSelect('admin@school.edu')}
                className="w-full bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 p-3 rounded-xl flex items-center gap-3 transition-all text-left cursor-pointer shadow-2xs"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs uppercase">
                  CX
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 tracking-tight">Charles Xavier</p>
                  <p className="text-[10px] text-slate-500 font-mono truncate">admin@school.edu</p>
                </div>
                <span className="text-[9px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded uppercase font-mono shrink-0">
                  Admin
                </span>
              </button>

              {/* Account 2: Teacher */}
              <button
                type="button"
                onClick={() => handleGoogleAccountSelect('teacher@school.edu')}
                className="w-full bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 p-3 rounded-xl flex items-center gap-3 transition-all text-left cursor-pointer shadow-2xs"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs uppercase">
                  JG
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 tracking-tight">Jean Grey</p>
                  <p className="text-[10px] text-slate-500 font-mono truncate">teacher@school.edu</p>
                </div>
                <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded uppercase font-mono shrink-0">
                  Teacher
                </span>
              </button>

              {/* Account 3: Bursar */}
              <button
                type="button"
                onClick={() => handleGoogleAccountSelect('bursar@school.edu')}
                className="w-full bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 p-3 rounded-xl flex items-center gap-3 transition-all text-left cursor-pointer shadow-2xs"
              >
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs uppercase">
                  HM
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 tracking-tight">Hank McCoy</p>
                  <p className="text-[10px] text-slate-500 font-mono truncate">bursar@school.edu</p>
                </div>
                <span className="text-[9px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded uppercase font-mono shrink-0">
                  Bursar
                </span>
              </button>

              {/* Add/Use Custom account toggle */}
              {!showCustomEmailInput ? (
                <button
                  type="button"
                  onClick={() => setShowCustomEmailInput(true)}
                  className="w-full bg-white hover:bg-slate-100 border border-slate-200/50 p-3 rounded-xl flex items-center gap-3 text-left hover:text-slate-900 text-slate-600 transition-all font-semibold text-xs cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-sm shrink-0">
                    +
                  </div>
                  <span>Use another email account</span>
                </button>
              ) : (
                <div className="bg-white border border-slate-250 p-3 rounded-xl space-y-2 animate-in slide-in-from-top-2 duration-200 shadow-sm">
                  <label htmlFor="customGoogleEmail" className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Simulate Google Profile Email</label>
                  <div className="flex gap-1.5">
                    <input
                      id="customGoogleEmail"
                      type="email"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      placeholder="e.g. denis@gmail.com"
                      className="flex-1 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customEmail.trim()) {
                          handleGoogleAccountSelect(customEmail.trim());
                        }
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all"
                    >
                      Use
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setShowCustomEmailInput(false); setCustomEmail(''); }}
                    className="text-[10.5px] font-semibold text-slate-400 hover:text-slate-600 transition-all cursor-pointer bg-transparent border-0"
                  >
                    Cancel Custom Input
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-4.5 text-[10.5px] leading-relaxed text-slate-450 border-t border-slate-100">
              To continue, Google will share your name, email address, language preference, and profile picture with Melora. Review the Privacy Policy.
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
