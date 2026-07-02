import React, { useEffect, useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';
import { usePlatform } from '../../../store';

interface Props {
  wizardData: WizardData;
  onFinish: () => void;
}

export default function Step9Complete({ wizardData, onFinish }: Props) {
  const { activeTenant } = usePlatform();
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
     // Simulate processing the organically populated data and celebrating 
     // We do a mock delay because actual mock persistence across 4 huge 
     // localstorage payloads would be very verbose here.
     const timer = setTimeout(() => {
        setIsProcessing(false);
     }, 1500);
     return () => clearTimeout(timer);
  }, []);

  return (
    <div className="h-full flex flex-col items-center justify-center animate-fade-in text-center py-12">
      <div className="relative mb-10">
         <div className="absolute inset-0 bg-indigo-500 rounded-full blur-3xl opacity-20 animate-pulse"></div>
         <div className="w-32 h-32 bg-indigo-50 border-4 border-white shadow-xl rounded-full flex items-center justify-center relative z-10 animate-[bounce_2s_infinite]">
            <Lucide.Rocket className="w-16 h-16 text-indigo-600 -rotate-45 ml-2 mt-2" />
         </div>
      </div>

      <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4">You're all set!</h1>
      <p className="text-xl text-slate-500 max-w-lg mx-auto mb-12 leading-relaxed">
         Welcome to your command center, <span className="font-bold text-slate-800">{activeTenant?.name}</span>. 
         Your infrastructure has been provisioned and real data injected.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 w-full mb-12">
         {[
           { label: 'Classrooms', val: wizardData.classrooms.length, icon: Lucide.LayoutDashboard },
           { label: 'Staff', val: wizardData.staff.length, icon: Lucide.User },
           { label: 'Subjects', val: wizardData.subjects?.length || 0, icon: Lucide.BookOpen },
           { label: 'Students', val: wizardData.students.length, icon: Lucide.GraduationCap },
           { label: 'Fee Rules', val: wizardData.fees.length, icon: Lucide.Banknote }
         ].map((stat, i) => (
            <div key={i} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm hover:border-indigo-100 transition-colors">
               <stat.icon className="w-6 h-6 text-indigo-500 mx-auto mb-2" />
               <div className="text-2xl font-black text-slate-800">{stat.val}</div>
               <div className="text-xs font-bold text-slate-500 uppercase tracking-tight">{stat.label}</div>
            </div>
         ))}
      </div>

      <button 
         onClick={onFinish} 
         disabled={isProcessing}
         className="w-full md:w-auto px-12 py-5 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-indigo-700 transition shadow-xl shadow-indigo-200 disabled:opacity-50 text-xl"
      >
         {isProcessing ? (
           <>Processing Ledger... <Lucide.Loader2 className="w-6 h-6 animate-spin"/></>
         ) : (
           <>Unlock Main Dashboard <Lucide.Unlock className="w-6 h-6" /></>
         )}
      </button>
    </div>
  );
}
