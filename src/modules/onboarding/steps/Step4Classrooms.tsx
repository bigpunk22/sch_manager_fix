import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['classrooms'];
  updateData: (d: WizardData['classrooms']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step4Classrooms({ data, updateData, onNext, onBack, onSkip }: Props) {
  const [newClass, setNewClass] = useState('');

  const addClass = (e: React.FormEvent) => {
     e.preventDefault();
     if (!newClass.trim()) return;
     updateData([...data, { id: crypto.randomUUID(), name: newClass.trim() }]);
     setNewClass('');
  };

  const removeClass = (id: string) => {
     updateData(data.filter(c => c.id !== id));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">Where will learning take place?</h2>
           <p className="text-slate-500 mt-2 text-lg">Create your initial batch of Classrooms. We do this first so we have somewhere to put the people.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Batch import later</button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8">
         <form onSubmit={addClass} className="flex gap-4 items-center">
            <div className="flex-1 relative">
               <Lucide.LayoutDashboard className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
               <input 
                  type="text" 
                  value={newClass} 
                  onChange={e => setNewClass(e.target.value)} 
                  placeholder="e.g. Grade 1A, Year 7 Math Room" 
                  className="w-full pl-12 pr-4 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg" 
               />
            </div>
            <button type="submit" disabled={!newClass.trim()} className="px-6 py-4 bg-slate-900 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50">
               <Lucide.Plus className="w-5 h-5" /> Add
            </button>
         </form>

         {data.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
               {data.map(c => (
                  <div key={c.id} className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg shadow-sm animate-fade-in-up">
                     <span className="font-semibold text-slate-700">{c.name}</span>
                     <button onClick={() => removeClass(c.id)} className="text-slate-400 hover:text-red-500"><Lucide.X className="w-4 h-4"/></button>
                  </div>
               ))}
            </div>
         )}
      </div>

      <div className="pt-8 flex justify-between items-center border-t border-slate-100">
         <button onClick={onBack} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition">Back</button>
         <button onClick={onNext} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
            {data.length > 0 ? 'Continue' : 'Skip & Continue'} <Lucide.ArrowRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}
