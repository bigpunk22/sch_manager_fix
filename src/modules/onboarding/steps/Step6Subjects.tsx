import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['subjects'];
  updateData: (d: WizardData['subjects']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const SUGGESTED_SUBJECTS = [
  'Mathematics',
  'English Language',
  'General Science',
  'Biology',
  'Chemistry',
  'Physics',
  'History',
  'Geography',
  'Social Studies',
  'Computer Science',
  'French',
  'Spanish',
  'Art & Design',
  'Physical Education',
  'Music'
];

export default function Step6Subjects({ data, updateData, onNext, onBack, onSkip }: Props) {
  const [newSubject, setNewSubject] = useState('');

  const addSubject = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    // Prevent duplicates
    if (data.some(s => s.name.toLowerCase() === trimmed.toLowerCase())) {
      return;
    }
    updateData([...data, { id: crypto.randomUUID(), name: trimmed }]);
    setNewSubject('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addSubject(newSubject);
  };

  const removeSubject = (id: string) => {
    updateData(data.filter(s => s.id !== id));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
        <div className="text-left">
          <h2 className="text-2xl font-extrabold text-slate-900">What subjects are taught at your school?</h2>
          <p className="text-slate-500 mt-2 text-lg">Register the academic subjects first so you can assign teachers to them in the next step.</p>
        </div>
        <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Skip for now</button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 space-y-6">
        <form onSubmit={handleFormSubmit} className="flex gap-4 items-center">
          <div className="flex-1 relative">
            <Lucide.BookOpen className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              value={newSubject} 
              onChange={e => setNewSubject(e.target.value)} 
              placeholder="e.g. Algebra, World History, Creative Writing" 
              className="w-full pl-12 pr-4 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg" 
            />
          </div>
          <button type="submit" disabled={!newSubject.trim()} className="px-6 py-4 bg-slate-900 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 disabled:opacity-50">
            <Lucide.Plus className="w-5 h-5" /> Add
          </button>
        </form>

        {/* Suggestions */}
        <div>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Popular Suggestions (Click to add)</h4>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_SUBJECTS.map((sub) => {
              const alreadyAdded = data.some(s => s.name.toLowerCase() === sub.toLowerCase());
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => addSubject(sub)}
                  disabled={alreadyAdded}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-1 border ${
                    alreadyAdded
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300 active:scale-95'
                  }`}
                >
                  {sub}
                  {!alreadyAdded && <Lucide.Plus className="w-3 h-3 text-slate-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {data.length > 0 && (
          <div className="border-t border-slate-200 pt-6">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Your Registered Subjects ({data.length})</h4>
            <div className="flex flex-wrap gap-3">
              {data.map(s => (
                <div key={s.id} className="flex items-center gap-2 bg-indigo-50 border border-indigo-150 px-4 py-2 rounded-xl shadow-xs animate-fade-in-up">
                  <span className="font-bold text-indigo-950 text-sm">{s.name}</span>
                  <button onClick={() => removeSubject(s.id)} className="text-indigo-400 hover:text-red-500 transition-colors">
                    <Lucide.X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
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
