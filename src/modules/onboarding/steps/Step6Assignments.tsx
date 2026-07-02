import React, { useState } from 'react';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  wizardData: WizardData;
  updateData: (d: WizardData['assignments']) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export default function Step6Assignments({ wizardData, updateData, onNext, onBack, onSkip }: Props) {
  const [teacherId, setTeacherId] = useState('');
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [customSubjectText, setCustomSubjectText] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { staff, classrooms, assignments, subjects = [] } = wizardData;

  // Sync isCustom based on whether pre-saved subjects exist
  React.useEffect(() => {
    if (subjects.length === 0) {
      setIsCustom(true);
    }
  }, [subjects]);

  const handleTeacherChange = (id: string) => {
    setTeacherId(id);
    setError('');
    setSuccessMsg('');
  };

  const toggleClassSelection = (id: string) => {
    setError('');
    setSuccessMsg('');
    if (selectedClassIds.includes(id)) {
      setSelectedClassIds(selectedClassIds.filter(cId => cId !== id));
    } else {
      setSelectedClassIds([...selectedClassIds, id]);
    }
  };

  const toggleSubjectSelection = (subName: string) => {
    setError('');
    setSuccessMsg('');
    if (selectedSubjects.includes(subName)) {
      setSelectedSubjects(selectedSubjects.filter(name => name !== subName));
    } else {
      setSelectedSubjects([...selectedSubjects, subName]);
    }
  };

  const selectAllClasses = () => {
    setError('');
    setSuccessMsg('');
    setSelectedClassIds(classrooms.map(c => c.id));
  };

  const clearAllClasses = () => {
    setError('');
    setSuccessMsg('');
    setSelectedClassIds([]);
  };

  const selectAllSubjects = () => {
    setError('');
    setSuccessMsg('');
    setSelectedSubjects(subjects.map(s => s.name));
  };

  const clearAllSubjects = () => {
    setError('');
    setSuccessMsg('');
    setSelectedSubjects([]);
  };

  const handleToggleMode = () => {
    setIsCustom(!isCustom);
    setError('');
    setSuccessMsg('');
    setSelectedSubjects([]);
    setCustomSubjectText('');
  };

  const handleCustomSubjectChange = (val: string) => {
    setCustomSubjectText(val);
    setError('');
    setSuccessMsg('');
  };

  const addAssignment = (e: React.FormEvent) => {
     e.preventDefault();
     if (!teacherId) {
       setError('Please select a teacher.');
       return;
     }

     if (selectedClassIds.length === 0) {
       setError('Please select at least one classroom.');
       return;
     }

     // Parse subjects to assign
     let subjectsToAssign: string[] = [];
     if (isCustom) {
       subjectsToAssign = customSubjectText
         .split(',')
         .map(s => s.trim())
         .filter(s => s.length > 0);
       
       if (subjectsToAssign.length === 0) {
         setError('Please enter at least one custom subject name.');
         return;
       }
     } else {
       subjectsToAssign = [...selectedSubjects];
       if (subjectsToAssign.length === 0) {
         setError('Please select at least one subject to assign.');
         return;
       }
     }

     const newAssignmentsList: typeof assignments = [];
     const conflictDetails: string[] = [];

     selectedClassIds.forEach(cId => {
       subjectsToAssign.forEach(subName => {
         // Enforce constraint: never assign 2 teachers to same class and subject
         const conflict = assignments.find(
           a => a.classId === cId && a.subject.trim().toLowerCase() === subName.toLowerCase()
         );

         if (conflict) {
           const assignedTeacherName = staff.find(s => s.id === conflict.teacherId)?.name || 'Another teacher';
           const className = classrooms.find(c => c.id === cId)?.name || 'this class';
           conflictDetails.push(`"${subName}" in ${className} is already assigned to ${assignedTeacherName}.`);
         } else {
           newAssignmentsList.push({
             id: `asg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
             teacherId,
             classId: cId,
             subject: subName
           });
         }
       });
     });

     if (newAssignmentsList.length === 0 && conflictDetails.length > 0) {
       setError(`No assignments added due to conflicts:\n${conflictDetails.join('\n')}`);
       return;
     }

     updateData([...assignments, ...newAssignmentsList]);
     
     const teacherName = staff.find(s => s.id === teacherId)?.name || 'Teacher';
     let notice = `Successfully assigned ${teacherName} to teach ${newAssignmentsList.length} classes/subjects combinations!`;
     if (conflictDetails.length > 0) {
       notice += ` (Skipped ${conflictDetails.length} conflicts).`;
     }
     
     setSuccessMsg(notice);
     setError('');
     
     // Partially reset selections except teacher to make it easy to continue
     setSelectedClassIds([]);
     setSelectedSubjects([]);
     setCustomSubjectText('');
  };

  const removeAssignment = (id: string) => {
    updateData(assignments.filter(a => a.id !== id));
    setError('');
    setSuccessMsg('');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-start justify-between">
         <div className="text-left">
           <h2 className="text-2xl font-extrabold text-slate-900">Who teaches what, and where?</h2>
           <p className="text-slate-500 mt-2 text-lg">Create assignments linking the staff members you created to classrooms.</p>
         </div>
         <button onClick={onSkip} className="text-sm font-semibold text-slate-400 hover:text-slate-600 bg-slate-100 px-4 py-2 rounded-lg">Skip for now</button>
      </div>

      {staff.length === 0 || classrooms.length === 0 ? (
         <div className="p-8 bg-amber-50 border border-amber-200 rounded-2xl text-center text-amber-700">
            <Lucide.AlertTriangle className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <h3 className="font-bold text-lg mb-1">Missing Dependencies</h3>
            <p className="text-sm">You need to add at least one Classroom and one Staff member in previous steps to create assignments.</p>
         </div>
      ) : (
         <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <form onSubmit={addAssignment} className="space-y-6">
               <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Teacher</label>
                  <select value={teacherId} onChange={e => handleTeacherChange(e.target.value)} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500 font-medium">
                     <option value="">Select Staff</option>
                     {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Classrooms Selector */}
                  <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3">
                     <div className="flex items-center justify-between">
                        <label className="block text-sm font-bold text-slate-700">Classrooms</label>
                        <div className="flex gap-2 text-xs">
                           <button type="button" onClick={selectAllClasses} className="text-indigo-600 font-extrabold hover:underline">Select All</button>
                           <span className="text-slate-300">|</span>
                           <button type="button" onClick={clearAllClasses} className="text-slate-500 font-extrabold hover:underline">Clear All</button>
                        </div>
                     </div>
                     <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1.5 border border-slate-100 rounded-xl bg-slate-50">
                        {classrooms.map(c => {
                           const isSelected = selectedClassIds.includes(c.id);
                           return (
                              <button
                                 key={c.id}
                                 type="button"
                                 onClick={() => toggleClassSelection(c.id)}
                                 className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all flex items-center gap-1.5 ${
                                    isSelected
                                       ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                       : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                                 }`}
                              >
                                 {isSelected ? <Lucide.Check className="w-4 h-4" /> : <Lucide.Plus className="w-4 h-4 text-slate-400" />}
                                 {c.name}
                              </button>
                           );
                        })}
                     </div>
                  </div>

                  {/* Subjects Selector */}
                  <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm space-y-3">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <label className="block text-sm font-bold text-slate-700">Subjects</label>
                           {subjects.length > 0 && (
                              <button 
                                 type="button" 
                                 onClick={handleToggleMode}
                                 className="text-[10px] text-indigo-600 font-extrabold hover:underline uppercase"
                              >
                                 {isCustom ? "Select Saved" : "Type Custom"}
                              </button>
                           )}
                        </div>
                        {subjects.length > 0 && !isCustom && (
                           <div className="flex gap-2 text-xs">
                              <button type="button" onClick={selectAllSubjects} className="text-indigo-600 font-semibold hover:underline">Select All</button>
                              <span className="text-slate-300">|</span>
                              <button type="button" onClick={clearAllSubjects} className="text-slate-500 font-semibold hover:underline">Clear All</button>
                           </div>
                        )}
                     </div>

                     {isCustom ? (
                        <div className="space-y-2">
                           <input 
                              type="text" 
                              value={customSubjectText} 
                              onChange={e => handleCustomSubjectChange(e.target.value)} 
                              placeholder="e.g. Mathematics, Algebra, Calculus (comma separated)" 
                              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-indigo-500 font-medium text-slate-800" 
                           />
                           <p className="text-[10px] text-slate-400 italic">Separate multiple custom subjects with commas.</p>
                        </div>
                     ) : (
                        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1.5 border border-slate-100 rounded-xl bg-slate-50">
                           {subjects.map(s => {
                              const isSelected = selectedSubjects.includes(s.name);
                              return (
                                 <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => toggleSubjectSelection(s.name)}
                                    className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-all flex items-center gap-1.5 ${
                                       isSelected
                                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                 >
                                    {isSelected ? <Lucide.Check className="w-4 h-4" /> : <Lucide.Plus className="w-4 h-4 text-slate-400" />}
                                    {s.name}
                                 </button>
                              );
                           })}
                        </div>
                     )}
                  </div>
               </div>

               <div className="flex justify-end pt-2">
                  <button 
                     type="submit" 
                     className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50"
                  >
                     <Lucide.Plus className="w-5 h-5" /> Add Assignment
                  </button>
               </div>
            </form>

            {error && (
               <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-red-700 animate-fade-in-up whitespace-pre-line font-medium">
                  <Lucide.AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span className="text-sm">{error}</span>
               </div>
            )}

            {successMsg && (
               <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-emerald-800 animate-fade-in-up font-medium">
                  <Lucide.CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span className="text-sm">{successMsg}</span>
               </div>
            )}

            {assignments.length > 0 && (
               <div className="mt-8 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Registered Assignments ({assignments.length})</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto">
                     {assignments.map(a => {
                        const teacher = staff.find(s => s.id === a.teacherId)?.name;
                        const targetClass = classrooms.find(c => c.id === a.classId)?.name;
                        return (
                           <div key={a.id} className="flex items-center justify-between bg-white border border-slate-200 px-4 py-3 rounded-xl shadow-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                 <div className="w-8 h-8 bg-green-50 text-green-600 rounded-full flex items-center justify-center shrink-0">
                                    <Lucide.Link className="w-4 h-4" />
                                 </div>
                                 <div className="min-w-0">
                                   <p className="font-bold text-slate-800 text-sm truncate">{teacher}</p>
                                   <p className="text-xs text-slate-500 truncate">Teaches <span className="font-semibold text-slate-750">{a.subject}</span> in <span className="font-semibold text-slate-750">{targetClass}</span></p>
                                 </div>
                              </div>
                              <button onClick={() => removeAssignment(a.id)} className="p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors shrink-0"><Lucide.Trash2 className="w-4 h-4"/></button>
                           </div>
                        )
                     })}
                  </div>
               </div>
            )}
         </div>
      )}

      <div className="pt-8 flex justify-between items-center border-t border-slate-100">
         <button onClick={onBack} className="px-6 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl transition">Back</button>
         <button onClick={onNext} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition shadow-lg shadow-indigo-200">
            {assignments.length > 0 ? 'Continue' : 'Skip & Continue'} <Lucide.ArrowRight className="w-5 h-5" />
         </button>
      </div>
    </div>
  );
}
