import React from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['calendar'];
  updateData: (d: WizardData['calendar']) => void;
  onNext: () => void;
  onBack: () => void;
}

export default function Step2Calendar({ data, updateData, onNext, onBack }: Props) {
  
  const addTerm = () => {
    updateData({ ...data, terms: [...data.terms, { name: '', start: '', end: '' }]});
  };

  const removeTerm = (index: number) => {
    const newTerms = [...data.terms];
    newTerms.splice(index, 1);
    updateData({ ...data, terms: newTerms });
  };

  const updateTerm = (index: number, field: keyof WizardData['calendar']['terms'][0], value: string) => {
    const newTerms = [...data.terms];
    newTerms[index] = { ...newTerms[index], [field]: value };
    updateData({ ...data, terms: newTerms });
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-extrabold text-slate-900">When does your school year happen?</h2>
        <p className="text-slate-500 mt-2 text-lg">Define your active Academic Year and break it down into teaching terms or semesters.</p>
      </div>

      <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Academic Year Name</label>
          <input type="text" value={data.yearName} onChange={e => updateData({...data, yearName: e.target.value})} placeholder="e.g. 2024-2025" className="w-full px-5 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 text-lg font-medium" />
        </div>
        <div className="grid grid-cols-2 gap-4">
           <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Year Start</label>
              <input type="date" value={data.start} onChange={e => updateData({...data, start: e.target.value})} className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-white" />
           </div>
           <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Year End</label>
              <input type="date" value={data.end} onChange={e => updateData({...data, end: e.target.value})} className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-white" />
           </div>
        </div>
      </div>

      <div className="space-y-4">
         <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-800">Academic Terms / Periods</h3>
            <button onClick={addTerm} className="text-indigo-600 font-bold text-sm bg-indigo-50 px-4 py-2 rounded-lg hover:bg-indigo-100 flex items-center gap-2">
               <Lucide.Plus className="w-4 h-4" /> Add Term
            </button>
         </div>

         {data.terms.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
               <p className="text-slate-500">No terms added yet. Add Fall/Spring or Trimesters.</p>
            </div>
         ) : (
            <div className="space-y-4">
              {data.terms.map((term, i) => (
                 <div key={i} className="flex flex-col md:flex-row gap-4 p-4 border border-slate-200 rounded-xl bg-white items-end shadow-sm">
                    <div className="flex-1 w-full">
                       <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Term Name</label>
                       <input type="text" value={term.name} onChange={e => updateTerm(i, 'name', e.target.value)} placeholder="e.g. Fall Term" className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:border-indigo-500" />
                    </div>
                    <div className="w-full sm:w-auto">
                       <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Start Date</label>
                       <input type="date" value={term.start} onChange={e => updateTerm(i, 'start', e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:border-indigo-500" />
                    </div>
                    <div className="w-full sm:w-auto">
                       <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">End Date</label>
                       <input type="date" value={term.end} onChange={e => updateTerm(i, 'end', e.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:border-indigo-500" />
                    </div>
                    <button onClick={() => removeTerm(i)} className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                       <Lucide.Trash2 className="w-5 h-5"/>
                    </button>
                 </div>
              ))}
            </div>
         )}
      </div>

      <div className="pt-8 flex justify-between items-center border-t border-slate-100">
         <button onClick={onBack} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition">Back</button>
         <button onClick={onNext} disabled={!data.yearName} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition disabled:opacity-50 shadow-lg shadow-indigo-200">
            Continue <Lucide.ArrowRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}
