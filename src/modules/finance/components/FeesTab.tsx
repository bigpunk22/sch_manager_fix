/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../../../store';
import { financeService } from '../services/financeService';
import * as Lucide from 'lucide-react';
import { FeeCategory } from '../types';

export default function FeesTab({ academicYearId }: { academicYearId: string }) {
  const { activeTenant } = usePlatform();
  const { data: fees, isLoading } = financeService.useFees(academicYearId);
  const addFeeMutation = financeService.useAddFee();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    category: 'tuition' as FeeCategory,
    amount: '',
    classId: '',
    isMandatory: true,
    description: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.amount) return;

    addFeeMutation.mutate({
      schoolId: activeTenant.id,
      name: formData.name,
      category: formData.category,
      amount: Number(formData.amount),
      classId: formData.classId || undefined,
      isMandatory: formData.isMandatory,
      description: formData.description,
      academicYearId
    }, {
      onSuccess: () => {
        setShowForm(false);
        setFormData({ name: '', category: 'tuition', amount: '', classId: '', isMandatory: true, description: '' });
      }
    });
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading fees structure...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Fee Structure Setup</h3>
          <p className="text-xs text-slate-500">Define standard charges, PTA dues, transport, and tuition for the selected term.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          {showForm ? <Lucide.X className="w-4 h-4" /> : <Lucide.Plus className="w-4 h-4" />}
          <span>{showForm ? 'Cancel' : 'Add Fee Item'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border text-sm border-slate-200 p-5 rounded-xl shadow-sm mb-6 flex flex-col gap-4">
          <h4 className="font-bold text-slate-800 border-b pb-2">New Fee Definition</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fee Name</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" required placeholder="e.g. Grade 1 Tuition" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as FeeCategory})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white">
                <option value="tuition">Tuition</option>
                <option value="pta">PTA</option>
                <option value="transport">Transport</option>
                <option value="hostel">Hostel</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Amount ($)</label>
              <input type="number" min="0" step="0.01" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" required />
            </div>
             <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Class (Optional)</label>
               <input type="text" placeholder="e.g. CLS-1A or leave blank for all" value={formData.classId} onChange={e => setFormData({...formData, classId: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.isMandatory} onChange={e => setFormData({...formData, isMandatory: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500" />
              <span className="text-sm font-bold text-slate-700">Mandatory Fee</span>
            </label>
          </div>
          <div className="flex justify-end mt-2">
            <button type="submit" disabled={addFeeMutation.isPending} className="bg-slate-900 text-white font-bold text-sm px-5 py-2 rounded-lg cursor-pointer disabled:opacity-50">
              {addFeeMutation.isPending ? 'Saving...' : 'Save Fee Entry'}
            </button>
          </div>
        </form>
      )}

      {/* List of defined fees */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-bold text-slate-700">Fee Item</th>
              <th className="px-6 py-3 font-bold text-slate-700">Category</th>
              <th className="px-6 py-3 font-bold text-slate-700">Type</th>
              <th className="px-6 py-3 font-bold text-slate-700 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {fees?.map(fee => (
              <tr key={fee.id} className="hover:bg-slate-50">
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-800">{fee.name}</div>
                  <div className="text-xs text-slate-500">{fee.description || 'General'} | {fee.classId ? `Class limits: ${fee.classId}` : 'Universal'}</div>
                </td>
                <td className="px-6 py-4">
                  <span className="uppercase text-[10px] tracking-wider font-bold bg-indigo-50 text-indigo-700 px-2 py-1 rounded inline-block">
                    {fee.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                   {fee.isMandatory ? <span className="text-green-600 font-bold text-xs"><Lucide.CheckCircle className="w-4 h-4 inline mr-1"/>Mandatory</span> : <span className="text-slate-500 font-medium text-xs">Optional</span>}
                </td>
                <td className="px-6 py-4 text-right font-bold font-mono text-slate-800 text-base">
                  ${fee.amount.toFixed(2)}
                </td>
              </tr>
            ))}
            {fees?.length === 0 && (
              <tr><td colSpan={4} className="text-center py-10 text-slate-500">No fee structures configured for this term.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
