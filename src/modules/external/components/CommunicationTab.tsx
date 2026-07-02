/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { externalService } from '../services/externalService';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';
import { AudienceType } from '../types';

export default function CommunicationTab() {
  const { currentUser } = usePlatform();
  const { data: broadcasts, isLoading: loadingBroadcasts } = externalService.useBroadcasts();
  const { data: templates } = externalService.useTemplates();
  const sendMutation = externalService.useSendBroadcast();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    subject: '',
    content: '',
    audienceType: 'all' as AudienceType,
    targetClassId: '',
  });

  const handleTemplateSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tpl = templates?.find(t => t.id === e.target.value);
    if (tpl) {
      setFormData({
        ...formData,
        subject: tpl.subject,
        content: tpl.content
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject || !formData.content) return;
    
    sendMutation.mutate({
      subject: formData.subject,
      content: formData.content,
      audienceType: formData.audienceType,
      targetClassId: formData.audienceType === 'class' ? formData.targetClassId : undefined,
      senderId: currentUser.id
    }, {
      onSuccess: () => {
        setShowForm(false);
        setFormData({ subject: '', content: '', audienceType: 'all', targetClassId: '' });
      }
    });
  };

  if (loadingBroadcasts) return <div className="p-8 text-center text-slate-500">Loading broadcast history...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-slate-800">Communication & Broadcasts</h3>
          <p className="text-xs text-slate-500">Send announcements to classes, parents, or staff.</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors cursor-pointer"
        >
          {showForm ? <Lucide.X className="w-4 h-4" /> : <Lucide.Send className="w-4 h-4" />}
          <span>{showForm ? 'Cancel Message' : 'Draft Broadcast'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border text-sm border-slate-200 p-5 rounded-xl shadow-md mb-6 flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
             <h4 className="font-bold text-slate-800">New Message Dispatch</h4>
             {templates && templates.length > 0 && (
               <select onChange={handleTemplateSelect} className="border border-slate-200 rounded px-2 py-1 text-xs bg-slate-50">
                 <option value="">Load from Template...</option>
                 {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
               </select>
             )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Target Audience</label>
              <select value={formData.audienceType} onChange={e => setFormData({...formData, audienceType: e.target.value as AudienceType})} className="w-full border border-slate-300 rounded px-3 py-2 bg-white">
                <option value="all">All School (System Wide)</option>
                <option value="staff">All Staff</option>
                <option value="parents">All Parents</option>
                <option value="students">All Students</option>
                <option value="class">Specific Class</option>
              </select>
            </div>
            
            {formData.audienceType === 'class' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Class ID</label>
                <input type="text" placeholder="e.g. CLS-1A" required value={formData.targetClassId} onChange={e => setFormData({...formData, targetClassId: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2" />
              </div>
            )}
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
             <input type="text" value={formData.subject} onChange={e => setFormData({...formData, subject: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 font-bold text-slate-800" required placeholder="Announcement Title" />
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-700 mb-1">Message Content</label>
             <textarea rows={4} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 text-slate-700 resize-y" required placeholder="Type the detailed message here..."></textarea>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={sendMutation.isPending} className="bg-slate-900 text-white font-bold text-sm px-6 py-2 rounded-lg cursor-pointer disabled:opacity-50 flex items-center gap-2">
              <Lucide.Send className="w-4 h-4" />
              {sendMutation.isPending ? 'Sending...' : 'Dispatch Message'}
            </button>
          </div>
        </form>
      )}

      {/* Broadcast History */}
      <div className="space-y-4">
        <h4 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Broadcast History</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {broadcasts?.slice().reverse().map(msg => (
            <div key={msg.id} className="bg-white border text-sm border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
               <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"></div>
               <div className="flex justify-between items-start mb-2">
                 <h5 className="font-bold text-slate-800">{msg.subject}</h5>
                 <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono uppercase tracking-wider whitespace-nowrap">
                    {msg.audienceType === 'class' ? msg.targetClassId : msg.audienceType}
                 </span>
               </div>
               <p className="text-slate-600 text-xs mb-4 line-clamp-3 leading-relaxed">{msg.content}</p>
               <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-100 pt-3">
                 <span className="flex items-center gap-1"><Lucide.User className="w-3 h-3"/> {msg.senderId}</span>
                 <span className="flex items-center gap-1"><Lucide.Clock className="w-3 h-3"/> {new Date(msg.createdAt).toLocaleString()}</span>
               </div>
            </div>
          ))}
          {broadcasts?.length === 0 && (
            <div className="col-span-full py-10 text-center text-slate-500 border border-dashed border-slate-300 rounded-xl">
               No messages have been broadcasted yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
