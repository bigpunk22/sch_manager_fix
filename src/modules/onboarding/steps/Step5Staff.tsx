import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['staff'];
  updateData: (d: WizardData['staff']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step5Staff({ data, updateData, onNext, onBack, onSkip }: Props) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Teacher');

  const addStaff = (e: React.FormEvent) => {
     e.preventDefault();
     if (!name.trim()) return;
     updateData([...data, { id: crypto.randomUUID(), name: name.trim(), role }]);
     setName('');
  };

  const removeStaff = (id: string) => updateData(data.filter(s => s.id !== id));

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">Let's bring in your educators.</h2>
           <p className="text-slate-500 mt-2 text-lg">Add key teachers to the system so we can assign them to classes next.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Batch import later</button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8">
         <form onSubmit={addStaff} className="flex gap-4 items-center">
            <div className="flex-1 relative">
               <Lucide.User className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
               <input 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="e.g. John Doe" 
                  className="w-full pl-12 pr-4 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg" 
               />
            </div>
            <select value={role} onChange={e => setRole(e.target.value)} className="w-48 px-4 py-4 border border-slate-300 rounded-xl bg-white text-lg focus:border-indigo-500">
               <option>Teacher</option>
               <option>Principal</option>
               <option>Admin</option>
            </select>
            <button type="submit" disabled={!name.trim()} className="px-6 py-4 bg-slate-900 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50">
               <Lucide.Plus className="w-5 h-5" /> Add
            </button>
         </form>

         {data.length > 0 && (
            <div className="mt-8 flex flex-col gap-3">
               {data.map(s => (
                  <div key={s.id} className="flex items-center justify-between bg-white border border-slate-200 px-5 py-3 rounded-xl shadow-sm animate-fade-in-up">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold">
                           {s.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{s.name}</p>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{s.role}</p>
                        </div>
                     </div>
                     <button onClick={() => removeStaff(s.id)} className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors"><Lucide.Trash2 className="w-4 h-4"/></button>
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
