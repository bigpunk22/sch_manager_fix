import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePlatform } from '../../store';
import { useQueryClient } from '@tanstack/react-query';
import * as Lucide from 'lucide-react';
import { onboardingService } from './services/onboardingService';

import Step1Identity from './steps/Step1Identity';
import Step2Calendar from './steps/Step2Calendar';
import Step3Grading from './steps/Step3Grading';
import Step4Classrooms from './steps/Step4Classrooms';
import Step5Staff from './steps/Step5Staff';
import Step6Subjects from './steps/Step6Subjects';
import Step6Assignments from './steps/Step6Assignments';
import Step7Students from './steps/Step7Students';
import Step8Financials from './steps/Step8Financials';
import Step9Complete from './steps/Step9Complete';

export interface WizardData {
  identity: {
    name: string;
    schoolType: string;
    country: string;
    timezone: string;
    currency: string;
  };
  calendar: { yearName: string; start: string; end: string; terms: { name: string; start: string; end: string }[] };
  grading: { components: { name: string; weight: number }[]; thresholds: { grade: string; min: number; max: number }[] };
  classrooms: { id: string; name: string }[];
  staff: { id: string; name: string; role: string }[];
  subjects: { id: string; name: string }[];
  assignments: { id: string; teacherId: string; classId: string; subject: string }[];
  students: { id: string; name: string; classId: string; parentName: string }[];
  fees: { id: string; name: string; amount: number; frequency: string }[];
}

const getInitialWizardData = (tenantName?: string): WizardData => {
  return {
    identity: onboardingService.detectInitialIdentity(tenantName),
    calendar: { yearName: '2024-2025', start: '', end: '', terms: [] },
    grading: { components: [{ name: 'Classwork', weight: 40 }, { name: 'Exam', weight: 60 }], thresholds: [{ grade: 'A', min: 90, max: 100 }, { grade: 'B', min: 80, max: 89 }, { grade: 'C', min: 70, max: 79 }, { grade: 'D', min: 60, max: 69 }, { grade: 'F', min: 0, max: 59 }] },
    classrooms: [],
    staff: [],
    subjects: [],
    assignments: [],
    students: [],
    fees: []
  };
};

export default function OnboardingWizard() {
  const { activeTenant, updateTenant, currentUser, setCurrentUser, setActiveTenant } = usePlatform();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(activeTenant?.onboardingStep || 1);
  const [isResetting, setIsResetting] = useState(false);
  const [wizardData, setWizardData] = useState<WizardData>(() => getInitialWizardData(activeTenant?.name));
  const [resetVanished, setResetVanished] = useState(() => {
    return localStorage.getItem(`sms_tenant_${activeTenant?.id || 'default'}_reset_vanished`) === 'true';
  });
  const totalSteps = 10;

  // Session guard: If there is no active user session, redirect to the login gateway instantly
  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  // 1. Centralized State Rehydration (Load draft from persistent storage)
  useEffect(() => {
    const draft = onboardingService.getDraft();
    if (draft) {
      setWizardData(draft);
    } else {
      setWizardData(getInitialWizardData());
    }
  }, []);

  // 2. Centralized State Storage Sync (Save draft immediately on change)
  useEffect(() => {
    onboardingService.saveDraft(wizardData);
  }, [wizardData]);

  const nextStep = () => {
    const next = currentStep + 1;
    setCurrentStep(next);
    updateTenant(activeTenant.id, { onboardingStep: next });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const prevStep = () => {
    setCurrentStep(Math.max(1, currentStep - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinish = async () => {
    try {
      await onboardingService.commitOnboarding(activeTenant.id, wizardData, activeTenant.name);
      queryClient.invalidateQueries();
    } catch (err) {
      console.error("Failed to finalize onboarding process:", err);
    }

    updateTenant(activeTenant.id, { isOnboarded: true, onboardingStep: 10 });
    navigate('/');
  };

  const stepTitles = [
    "Identity", "Calendar", "Grading Rules", "Classrooms", "Staff", "Subjects", "Assignments", "Students", "Financials", "Takeoff"
  ];

  if (!activeTenant) return null;

  if (isResetting) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white p-10 shadow-xl rounded-3xl text-center border border-slate-200 flex flex-col items-center gap-6 animate-pulse">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
            <Lucide.Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Resetting Database...</h2>
            <p className="text-slate-500 mt-2">Wiping all local drafts and resetting backend values instantly.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center py-12 px-4 sm:px-6 font-sans">
      <div className="w-full max-w-4xl bg-white shadow-xl rounded-3xl overflow-hidden ring-1 ring-slate-200 animate-fade-in-up">
        
        {/* Header & Progress */}
        <div className="bg-slate-900 px-8 py-8 text-white relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.4) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                 <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                    <Lucide.Sparkles className="w-6 h-6 text-white" />
                 </div>
                 <h1 className="text-3xl font-bold tracking-tight">Guided Setup</h1>
              </div>
              <p className="text-slate-400 font-medium tracking-wide">
                Step {currentStep} of {totalSteps} &mdash; <span className="text-white">{stepTitles[currentStep-1]}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!resetVanished && (
                <button 
                  onClick={async () => {
                    try {
                      setIsResetting(true);
                      const tenantId = activeTenant?.id || '';
                      if (tenantId) {
                        await onboardingService.resetSystemData(tenantId);
                        updateTenant(tenantId, { onboardingStep: 1, isOnboarded: false });
                        localStorage.setItem(`sms_tenant_${tenantId}_reset_vanished`, 'true');
                        setResetVanished(true);
                      }
                      setWizardData(getInitialWizardData(activeTenant?.name));
                      setCurrentStep(1);
                      queryClient.clear();
                      
                      // Small delay to simulate nice UI layout reset
                      setTimeout(() => {
                        setIsResetting(false);
                      }, 500);
                    } catch (e) {
                      setIsResetting(false);
                      console.error("Reset failed:", e);
                    }
                  }}
                  className="text-sm px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors font-semibold flex items-center gap-2 shadow-md shadow-red-950/20"
                >
                  <Lucide.Trash2 className="w-4 h-4" /> Reset Database
                </button>
              )}
              <button 
                onClick={() => {
                  navigate('/login');
                }}
                className="text-sm px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl backdrop-blur-md transition-colors font-semibold flex items-center gap-2"
              >
                <Lucide.Save className="w-4 h-4" /> Save & Resume Later
              </button>
            </div>
          </div>

          <div className="mt-8 relative z-10">
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden flex">
              <div 
                className="h-full bg-indigo-500 transition-all duration-700 ease-out rounded-full relative"
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              >
                 <div className="absolute top-0 right-0 bottom-0 left-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.2)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px] animate-[shimmer_1s_infinite_linear]"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-8 md:p-12 min-h-[500px]">
          {currentStep === 1 && <Step1Identity data={wizardData.identity} updateData={(d) => setWizardData({...wizardData, identity: d})} onNext={nextStep} />}
          {currentStep === 2 && <Step2Calendar data={wizardData.calendar} updateData={(d) => setWizardData({...wizardData, calendar: d})} onNext={nextStep} onBack={prevStep} />}
          {currentStep === 3 && <Step3Grading data={wizardData.grading} updateData={(d) => setWizardData({...wizardData, grading: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 4 && <Step4Classrooms data={wizardData.classrooms} updateData={(d) => setWizardData({...wizardData, classrooms: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 5 && <Step5Staff data={wizardData.staff} updateData={(d) => setWizardData({...wizardData, staff: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 6 && <Step6Subjects data={wizardData.subjects} updateData={(d) => setWizardData({...wizardData, subjects: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 7 && <Step6Assignments wizardData={wizardData} updateData={(d) => setWizardData({...wizardData, assignments: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 8 && <Step7Students wizardData={wizardData} updateData={(d) => setWizardData({...wizardData, students: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 9 && <Step8Financials data={wizardData.fees} updateData={(d) => setWizardData({...wizardData, fees: d})} onNext={nextStep} onBack={prevStep} onSkip={nextStep} />}
          {currentStep === 10 && <Step9Complete onFinish={handleFinish} wizardData={wizardData} />}
        </div>
      </div>
    </div>
  );
}
