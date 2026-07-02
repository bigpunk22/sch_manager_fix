import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['fees'];
  updateData: (d: WizardData['fees']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step8Financials({ data, updateData, onNext, onBack, onSkip }: Props) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [frequency, setFrequency] = useState('Periodically');

  const addFee = (e: React.FormEvent) => {
     e.preventDefault();
     if (!name.trim() || !amount) return;
     updateData([...data, { id: crypto.randomUUID(), name: name.trim(), amount: Number(amount), frequency }]);
     setName('');
     setAmount('');
  };

  const removeFee = (id: string) => updateData(data.filter(s => s.id !== id));

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">How will you manage billing?</h2>
           <p className="text-slate-500 mt-2 text-lg">Define standard Fee Templates (e.g. Tuition, Transport) to apply to students.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Skip for now</button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8">
         <form onSubmit={addFee} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1">
               <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Category Name</label>
               <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Base Tuition" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500" />
            </div>
            <div className="md:col-span-1">
               <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Frequency</label>
               <select value={frequency} onChange={e => setFrequency(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500 font-medium text-slate-700">
                  <option value="Periodically">Periodically</option>
                  <option value="Yearly">Yearly</option>
               </select>
            </div>
            <div>
               <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Amount</label>
               <input type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} placeholder="0.00" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500" />
            </div>
            <button type="submit" disabled={!name || !amount} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50">
               <Lucide.Plus className="w-5 h-5" /> Add Fee
            </button>
         </form>

         {data.length > 0 && (
            <div className="mt-8 space-y-3">
               {data.map(f => (
                  <div key={f.id} className="flex items-center justify-between bg-white border border-slate-200 px-5 py-4 rounded-xl shadow-sm">
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
                           <Lucide.Banknote className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{f.name}</p>
                          <p className="text-sm text-slate-500 font-medium">Charged <span className="text-emerald-700">${f.amount}</span> / {f.frequency}</p>
                        </div>
                     </div>
                     <button onClick={() => removeFee(f.id)} className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors"><Lucide.Trash2 className="w-4 h-4"/></button>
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
