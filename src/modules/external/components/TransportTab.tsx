/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { externalService } from '../services/externalService';
import * as Lucide from 'lucide-react';

export default function TransportTab() {
  const { data: routes, isLoading: loadingRoutes } = externalService.useRoutes();
  const { data: assignments, isLoading: loadingAssignments } = externalService.useAssignments();
  const { data: buses, isLoading: loadingBuses } = externalService.useBuses();
  
  const assignMutation = externalService.useAssignStudent();

  const [studentId, setStudentId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [pickupStop, setPickupStop] = useState('');

  const activeRoute = routes?.find(r => r.id === routeId);

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !routeId || !pickupStop) return;
    assignMutation.mutate({ studentId, routeId, pickupStop }, {
      onSuccess: () => {
        setStudentId('');
        setRouteId('');
        setPickupStop('');
      }
    });
  };

  if (loadingRoutes || loadingAssignments || loadingBuses) {
    return <div className="p-10 text-center text-slate-500">Loading transport manifest...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Transport Logistics</h3>
          <p className="text-xs text-slate-500">Manage bus routes, drivers, and student transit assignments.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
           <form onSubmit={handleAssign} className="bg-slate-50 border border-slate-200 p-5 rounded-xl shadow-sm flex flex-col gap-4">
             <h4 className="font-bold text-slate-800 border-b pb-2">Assign Student to Route</h4>
             
             <div>
               <label className="block text-xs font-bold text-slate-700 mb-1">Student ID</label>
               <input type="text" value={studentId} onChange={e => setStudentId(e.target.value)} className="w-full border border-slate-300 rounded px-3 py-2 bg-white text-sm" placeholder="e.g. STU-001" required />
             </div>

             <div>
               <label className="block text-xs font-bold text-slate-700 mb-1">Select Route</label>
               <select value={routeId} onChange={e => { setRouteId(e.target.value); setPickupStop(''); }} className="w-full border border-slate-300 rounded px-3 py-2 bg-white text-sm" required>
                 <option value="">-- Choose Route --</option>
                 {routes?.map(rt => (
                   <option key={rt.id} value={rt.id}>{rt.name}</option>
                 ))}
               </select>
             </div>

             {activeRoute && (
               <div>
                 <label className="block text-xs font-bold text-slate-700 mb-1">Pickup / Drop-off Stop</label>
                 <select value={pickupStop} onChange={e => setPickupStop(e.target.value)} className="w-full border border-slate-300 rounded px-3 py-2 bg-white text-sm" required>
                   <option value="">-- Choose Target Stop --</option>
                   {activeRoute.stops.map(stop => (
                     <option key={stop} value={stop}>{stop}</option>
                   ))}
                 </select>
               </div>
             )}

             <button type="submit" disabled={assignMutation.isPending} className="bg-indigo-600 text-white font-bold text-sm px-4 py-2 rounded-lg cursor-pointer hover:bg-indigo-700 transition mt-2">
               {assignMutation.isPending ? 'Saving...' : 'Confirm Assignment'}
             </button>
           </form>

           <div className="bg-white border text-sm border-slate-200 rounded-xl overflow-hidden shadow-sm">
             <div className="bg-slate-50 px-4 py-3 font-bold text-slate-700 border-b border-slate-200">Registered Buses</div>
             <ul className="divide-y divide-slate-100">
               {buses?.map(bus => (
                 <li key={bus.id} className="p-4 flex items-center justify-between">
                   <div>
                     <div className="font-bold text-slate-800">{bus.plateNumber}</div>
                     <div className="text-xs text-slate-500">Capacity: {bus.capacity} seats</div>
                   </div>
                   <div className="text-right">
                     <div className="font-bold text-xs text-slate-700">{bus.driverName}</div>
                     <div className="text-[10px] text-slate-500 font-mono">{bus.driverPhone}</div>
                   </div>
                 </li>
               ))}
             </ul>
           </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
             <div className="p-4 border-b border-slate-200 bg-slate-50 font-bold text-slate-700 flex items-center justify-between">
               <span>Transit Manifest</span>
               <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">{assignments?.length} Assigned</span>
             </div>
             <table className="w-full text-left text-sm whitespace-nowrap">
               <thead className="bg-white border-b border-slate-100 text-xs uppercase tracking-widest font-bold text-slate-500">
                 <tr>
                   <th className="px-6 py-3">Student ID</th>
                   <th className="px-6 py-3">Assigned Route</th>
                   <th className="px-6 py-3">Designated Stop</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-50">
                 {assignments?.map(asn => {
                   const route = routes?.find(r => r.id === asn.routeId);
                   return (
                     <tr key={asn.id} className="hover:bg-slate-50">
                       <td className="px-6 py-4 font-mono font-bold text-slate-700">{asn.studentId}</td>
                       <td className="px-6 py-4 font-bold text-slate-800">{route?.name || 'Unknown'}</td>
                       <td className="px-6 py-4 text-slate-600 flex items-center gap-2">
                         <Lucide.MapPin className="w-3 h-3 text-red-500" />
                         {asn.pickupStop}
                       </td>
                     </tr>
                   )
                 })}
                 {assignments?.length === 0 && (
                   <tr><td colSpan={3} className="text-center py-8 text-slate-500 text-xs">No students currently assigned to routes.</td></tr>
                 )}
               </tbody>
             </table>
          </div>
        </div>
      </div>
    </div>
  );
}
