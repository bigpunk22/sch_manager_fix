import React from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['grading'];
  updateData: (d: WizardData['grading']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step3Grading({ data, updateData, onNext, onBack, onSkip }: Props) {
  const totalWeight = data.components.reduce((sum, c) => sum + (c.weight || 0), 0);

  const addComponent = () => updateData({ ...data, components: [...data.components, { name: '', weight: 0 }] });
  const updateComponent = (index: number, field: 'name'|'weight', val: string | number) => {
     const newC = [...data.components];
     newC[index] = { ...newC[index], [field]: val };
     updateData({ ...data, components: newC });
  }
  const removeComponent = (index: number) => {
     const newC = [...data.components];
     newC.splice(index, 1);
     updateData({ ...data, components: newC });
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">How will you evaluate your students?</h2>
           <p className="text-slate-500 mt-2 text-lg">Define the assessment components that make up a final subject grade.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Skip for now</button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
         <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800">Assessment Components</h3>
            <div className={`px-4 py-1.5 rounded-full text-sm font-bold ${totalWeight === 100 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
               Total: {totalWeight}%
            </div>
         </div>

         <div className="space-y-3">
            {data.components.map((comp, i) => (
                <div key={i} className="flex gap-4 items-center">
                   <input type="text" value={comp.name} onChange={e => updateComponent(i, 'name', e.target.value)} placeholder="e.g. Mid-Term" className="flex-1 px-4 py-3 bg-white border border-slate-300 rounded-xl" />
                   <div className="relative w-32">
                     <input type="number" value={comp.weight} onChange={e => updateComponent(i, 'weight', parseInt(e.target.value)||0)} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl pr-8" />
                     <span className="absolute right-4 top-3.5 text-slate-400 font-bold">%</span>
                   </div>
                   <button onClick={() => removeComponent(i)} className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl">
                      <Lucide.X className="w-5 h-5"/>
                   </button>
                </div>
            ))}
         </div>
         <button onClick={addComponent} className="mt-4 text-indigo-600 font-bold text-sm bg-indigo-50 px-4 py-2.5 rounded-lg hover:bg-indigo-100 flex items-center gap-2">
            <Lucide.Plus className="w-4 h-4" /> Add Component
         </button>
         {totalWeight !== 100 && <p className="text-red-500 text-sm mt-4 font-medium flex items-center gap-2"><Lucide.AlertCircle className="w-4 h-4"/> Components must equal exactly 100%</p>}
      </div>

      <div className="pt-8 flex justify-between items-center border-t border-slate-100">
         <button onClick={onBack} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition">Back</button>
         <button onClick={onNext} disabled={totalWeight !== 100} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition disabled:opacity-50 shadow-lg shadow-indigo-200">
            Continue <Lucide.ArrowRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}
