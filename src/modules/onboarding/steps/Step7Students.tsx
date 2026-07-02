import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  wizardData: WizardData;
  updateData: (d: WizardData['students']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step7Students({ wizardData, updateData, onNext, onBack, onSkip }: Props) {
  const [name, setName] = useState('');
  const [classId, setClassId] = useState('');
  const [parentName, setParentName] = useState('');

  const { classrooms, students } = wizardData;

  const addStudent = (e: React.FormEvent) => {
     e.preventDefault();
     if (!name.trim() || !classId) return;
     updateData([...students, { id: crypto.randomUUID(), name: name.trim(), classId, parentName: parentName.trim() }]);
     setName(''); 
     setParentName('');
  };

  const removeStudent = (id: string) => updateData(students.filter(s => s.id !== id));

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">Time to enroll your students.</h2>
           <p className="text-slate-500 mt-2 text-lg">Register a few students directly into the classrooms you created.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Batch import later</button>
      </div>

      {classrooms.length === 0 ? (
         <div className="p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center text-amber-700">
            <Lucide.AlertTriangle className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <h3 className="font-bold text-lg mb-1">Missing Dependencies</h3>
            <p className="text-sm">You need to add at least one Classroom before enrolling students.</p>
         </div>
      ) : (
         <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8">
            <form onSubmit={addStudent} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
               <div className="md:col-span-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Student Name</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alice Smith" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500" />
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Assign to Class</label>
                  <select value={classId} onChange={e => setClassId(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500">
                     <option value="">Select Class</option>
                     {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Parent / Guardian Name</label>
                  <input type="text" value={parentName} onChange={e => setParentName(e.target.value)} placeholder="e.g. Robert Smith" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500" />
               </div>
               <button type="submit" disabled={!name || !classId} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50">
                  <Lucide.Plus className="w-5 h-5" /> Enroll
               </button>
            </form>

            {students.length > 0 && (
               <div className="mt-8 space-y-3">
                  {students.map(s => {
                     const targetClass = classrooms.find(c => c.id === s.classId)?.name;
                     return (
                        <div key={s.id} className="flex items-center justify-between bg-white border border-slate-200 px-5 py-4 rounded-xl shadow-sm">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                                 <Lucide.GraduationCap className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="font-bold text-slate-800">{s.name}</p>
                                <p className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                                   <span className="flex items-center gap-1 font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded"><Lucide.Hash className="w-3 h-3"/> {targetClass}</span>
                                   {s.parentName && <span className="flex items-center gap-1 text-slate-500 bg-slate-100 px-2 py-0.5 rounded"><Lucide.User className="w-3 h-3"/> Parent: {s.parentName}</span>}
                                </p>
                              </div>
                           </div>
                           <button onClick={() => removeStudent(s.id)} className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors"><Lucide.Trash2 className="w-4 h-4"/></button>
                        </div>
                     )
                  })}
               </div>
            )}
         </div>
      )}

      <div className="pt-8 flex justify-between items-center border-t border-slate-100">
         <button onClick={onBack} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition">Back</button>
         <button onClick={onNext} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
            {students.length > 0 ? 'Continue' : 'Skip & Continue'} <Lucide.ArrowRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}
