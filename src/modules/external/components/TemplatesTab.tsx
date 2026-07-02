/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { externalService } from '../services/externalService';
import * as Lucide from 'lucide-react';

export default function TemplatesTab() {
  const { data: templates, isLoading } = externalService.useTemplates();
  const saveMutation = externalService.useSaveTemplate();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    content: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.subject || !formData.content) return;

    saveMutation.mutate(formData, {
      onSuccess: () => {
        setShowForm(false);
        setFormData({ name: '', subject: '', content: '' });
      }
    });
  };

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading templates...</div>;

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Message Templates</h3>
          <p className="text-xs text-slate-500">Standardized formats for recurring communication tasks.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {showForm ? <Lucide.X className="w-4 h-4" /> : <Lucide.Plus className="w-4 h-4" />}
          <span>{showForm ? 'Cancel Creation' : 'Create Template'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border text-sm border-slate-200 p-5 rounded-xl shadow-sm mb-6 flex flex-col gap-4">
          <h4 className="font-bold text-slate-800 border-b pb-2">New Template Configuration</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Template Internal Name</label>
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 bg-slate-50" required placeholder="e.g. Fee Reminder" />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Default Subject Line</label>
              <input type="text" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" required placeholder="e.g. Overdue Payment Notice" />
            </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-700 mb-1">Template Content</label>
             <p className="text-[10px] text-slate-500 mb-2">Use curly braces for merge variables. e.g. hello {'{student_name}'}</p>
             <textarea rows={5} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 text-slate-700 font-mono text-xs" required placeholder="Dear Provider..."></textarea>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saveMutation.isPending} className="bg-indigo-600 text-white font-bold text-sm px-6 py-2 rounded-lg cursor-pointer disabled:opacity-50">
              {saveMutation.isPending ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {templates?.map(tpl => (
          <div key={tpl.id} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
             <div className="bg-white p-4 border-b border-slate-200">
               <h4 className="font-extrabold text-slate-800">{tpl.name}</h4>
               <p className="text-[10px] font-mono text-slate-400 mt-1 uppercase tracking-wider">ID: {tpl.id}</p>
             </div>
             <div className="p-4 flex-1 flex flex-col">
               <div className="mb-2">
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Subject</span>
                 <p className="text-sm font-semibold text-slate-700">{tpl.subject}</p>
               </div>
               <div>
                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Body Preview</span>
                 <p className="text-xs text-slate-600 font-mono line-clamp-4 leading-relaxed">{tpl.content}</p>
               </div>
             </div>
          </div>
        ))}
        {templates?.length === 0 && (
           <div className="col-span-full text-center py-12 text-slate-500">
             No templates found in library.
           </div>
        )}
      </div>

    </div>
  );
}
