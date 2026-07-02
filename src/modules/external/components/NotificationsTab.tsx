/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { externalService } from '../services/externalService';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';

export default function NotificationsTab() {
  const { currentUser } = usePlatform();
  const { data: notifications, isLoading } = externalService.useNotifications(currentUser.id);
  const markAsReadMutation = externalService.useMarkAsRead();

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading notifications inbox...</div>;

  const handleMarkRead = (id: string) => {
    markAsReadMutation.mutate(id);
  };

  const getIcon = (category: string) => {
    switch (category) {
      case 'payment': return <Lucide.CreditCard className="w-5 h-5 text-emerald-600" />;
      case 'academic': return <Lucide.GraduationCap className="w-5 h-5 text-blue-600" />;
      case 'transport': return <Lucide.Bus className="w-5 h-5 text-amber-600" />;
      case 'general':
      case 'system':
      default:
        return <Lucide.Bell className="w-5 h-5 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center border-b border-slate-200 pb-4">
        <div>
          <h3 className="font-bold text-slate-800">System Notifications</h3>
          <p className="text-xs text-slate-500">Alerts, updates, and messaging aimed at your profile.</p>
        </div>
        <div className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer transition">
          Mark all as read
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {notifications?.slice().reverse().map(notif => (
          <div 
            key={notif.id} 
            className={`flex items-start gap-4 p-4 border rounded-xl transition-colors ${notif.isRead ? 'bg-white border-slate-200 opacity-75' : 'bg-indigo-50/30 border-indigo-100 shadow-sm'}`}
            onClick={() => !notif.isRead && handleMarkRead(notif.id)}
          >
            <div className={`mt-1 p-2 rounded-full ${notif.isRead ? 'bg-slate-100' : 'bg-white shadow-xs'}`}>
              {getIcon(notif.category)}
            </div>
            
            <div className="flex-1">
              <div className="flex justify-between items-start mb-1">
                 <h4 className={`text-sm ${notif.isRead ? 'font-semibold text-slate-700' : 'font-extrabold text-slate-900'}`}>
                   {notif.title}
                 </h4>
                 <span className="text-[10px] text-slate-400 font-mono tracking-wider ml-4 whitespace-nowrap">
                   {new Date(notif.createdAt).toLocaleDateString()}
                 </span>
              </div>
              <p className={`text-xs ${notif.isRead ? 'text-slate-500' : 'text-slate-700 font-medium'}`}>
                {notif.message}
              </p>
            </div>

            {!notif.isRead && (
              <div className="w-2 h-2 rounded-full bg-indigo-600 mt-2 shrink-0"></div>
            )}
          </div>
        ))}

        {notifications?.length === 0 && (
          <div className="py-20 text-center flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
            <Lucide.BellOff className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="font-bold text-slate-600">You're all caught up!</h4>
            <p className="text-xs text-slate-400 mt-1">No new system alerts or notifications in your inbox.</p>
          </div>
        )}
      </div>
    </div>
  );
}
