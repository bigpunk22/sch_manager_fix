/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../../../store';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

export default function TransportTab({ academicYearId }: { academicYearId: string }) {
  const { activeTenant } = usePlatform();
  const { data: routes, isLoading: loadingRoutes } = financeService.useTransportRoutes();
  const { data: allStudentTransports = [], isLoading: loadingTransports } = financeService.useStudentTransports();
  const studentTransports = allStudentTransports.filter(t => t.academicYearId === academicYearId);
  
  const assignMutation = financeService.useAssignTransport();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    studentId: '',
    routeId: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentId || !formData.routeId) return;

    assignMutation.mutate({
      schoolId: activeTenant.id,
      studentId: formData.studentId,
      routeId: formData.routeId,
      academicYearId
    }, {
      onSuccess: () => {
        setShowForm(false);
        setFormData({ studentId: '', routeId: '' });
      }
    });
  };

  if (loadingRoutes) return <div className="p-8 text-center text-slate-500">Loading transport manifest...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Transport & Routing Billing</h3>
          <p className="text-xs text-slate-500">Assign students to bus routes to auto-include fees in their term invoices.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors cursor-pointer"
        >
           {showForm ? <Lucide.X className="w-4 h-4" /> : <Lucide.Bus className="w-4 h-4" />}
          <span>{showForm ? 'Close Board' : 'Assign Student to Route'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 p-5 rounded-xl shadow-sm mb-6 flex flex-col md:flex-row gap-4 items-end">
           <div className="flex-1">
             <label className="block text-xs font-bold text-slate-700 mb-1">Student ID Target</label>
             <input type="text" value={formData.studentId} onChange={e => setFormData({...formData, studentId: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white" placeholder="e.g. STU-001" required />
           </div>
           
           <div className="flex-1">
             <label className="block text-xs font-bold text-slate-700 mb-1">Select Transit Route</label>
             <select value={formData.routeId} onChange={e => setFormData({...formData, routeId: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white" required>
               <option value="">-- Choose Route --</option>
               {routes?.map(rt => (
                 <option key={rt.id} value={rt.id}>{rt.name} (${rt.costPerTerm}/term)</option>
               ))}
             </select>
           </div>
           
           <button type="submit" disabled={assignMutation.isPending} className="bg-slate-900 text-white font-bold text-sm px-5 py-2.5 rounded-lg cursor-pointer h-[42px]">
             {assignMutation.isPending ? 'Saving...' : 'Confirm Assignment'}
           </button>
        </form>
      )}

      {/* Roster splits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 font-bold text-slate-700 flex items-center justify-between">
            <span>Available Transit Routes</span>
            <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">{routes?.length} Routes</span>
          </div>
          <ul className="divide-y divide-slate-100">
             {routes?.map(rt => (
               <li key={rt.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                 <div>
                   <div className="font-bold text-sm text-slate-800">{rt.name}</div>
                   <div className="text-xs text-slate-500">{rt.description}</div>
                 </div>
                 <div className="font-bold font-mono text-indigo-700">${rt.costPerTerm}</div>
               </li>
             ))}
          </ul>
        </div>
        
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 font-bold text-slate-700 flex items-center justify-between">
            <span>Active Student Manifest</span>
            <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">{studentTransports.length} Students</span>
          </div>
          <ul className="divide-y divide-slate-100">
             {studentTransports.map(st => {
               const routeDef = routes?.find(r => r.id === st.routeId);
               return (
                 <li key={st.id} className="p-4 flex justify-between items-center hover:bg-slate-50">
                   <div>
                     <div className="font-bold font-mono text-sm text-slate-800">{st.studentId}</div>
                     <div className="text-xs text-slate-500">Route Assigned</div>
                   </div>
                   <div className="text-right">
                     <div className="font-bold text-xs text-slate-700">{routeDef?.name || 'Unknown Route'}</div>
                     <div className="text-[10px] uppercase font-bold text-slate-400 font-mono">Linked to invoice run</div>
                   </div>
                 </li>
               );
             })}
             {studentTransports.length === 0 && (
               <li className="p-8 text-center text-slate-500 text-sm">No students assigned to transit routes this term.</li>
             )}
          </ul>
        </div>
      </div>
    </div>
  );
}
