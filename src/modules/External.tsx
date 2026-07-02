/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { usePlatform } from '../store';
import TransportTab from './external/components/TransportTab';
import CommunicationTab from './external/components/CommunicationTab';
import NotificationsTab from './external/components/NotificationsTab';
import TemplatesTab from './external/components/TemplatesTab';
import * as Lucide from 'lucide-react';
import { PERMISSIONS } from '../permissions';

type ExternalTab = 'transport' | 'communication' | 'notifications' | 'templates';

export default function External() {
  const { currentUser } = usePlatform();
  const [activeTab, setActiveTab] = useState<ExternalTab>('notifications');

  // Tabs definitions with metadata
  const tabsConfig = [
    { id: 'notifications', label: 'Inbox & Alerts', icon: Lucide.Bell, permission: PERMISSIONS.DASHBOARD_VIEW },
    { id: 'communication', label: 'Broadcast Console', icon: Lucide.Megaphone, permission: PERMISSIONS.COMMUNICATION_SEND },
    { id: 'templates', label: 'Message Templates', icon: Lucide.FileCode2, permission: PERMISSIONS.COMMUNICATION_SEND },
    { id: 'transport', label: 'Transport Hub', icon: Lucide.BusFront, permission: PERMISSIONS.TRANSPORT_VIEW },
  ];

  // Filter tabs authorized for this user based on their active permissions
  const visibleTabs = tabsConfig.filter(
    (tab) => currentUser?.permissions.includes(tab.permission) || currentUser?.permissions.includes('*')
  );

  const permissionsKey = currentUser?.permissions?.join(',') || '';

  // Ensure active tab is visible safely via hook lifecycle
  React.useEffect(() => {
    const isTabVisible = visibleTabs.some(t => t.id === activeTab);
    if (visibleTabs.length > 0 && !isTabVisible) {
      setActiveTab(visibleTabs[0].id as ExternalTab);
    }
  }, [permissionsKey, activeTab]);

  return (
    <div className="space-y-6" id="external_layout">
      
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl text-indigo-400">
             <Lucide.Globe2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight font-sans text-white">
              External Interaction Layer
            </h2>
            <p className="text-xs text-slate-400 font-medium mt-1">
              Centralized operational hub for messaging, notifications, and logistics.
            </p>
          </div>
        </div>
        
        <div className="flex flex-col items-end">
           <span className="text-[10px] uppercase font-bold text-slate-500 font-mono">Current User Identity</span>
           <span className="text-sm font-bold text-indigo-300 font-sans leading-none mt-1">
             {currentUser.name}
           </span>
           <span className="text-[10px] uppercase font-bold text-slate-500 mt-1 bg-slate-800 px-2 py-0.5 rounded">
             Role: <span className="text-slate-300">{currentUser.role}</span>
           </span>
        </div>
      </div>

      {/* Primary Sub-Systems Workspace Tabs */}
      <div className="border-b border-slate-200 flex flex-wrap gap-2 print:hidden scrollbar-none overflow-x-auto">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ExternalTab)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-bold text-xs transition-all relative cursor-pointer ${
                isActive
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/20'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Render Workspace Tab View Panels */}
      <div className="mt-4">
        {activeTab === 'notifications' && <NotificationsTab />}
        {activeTab === 'communication' && <CommunicationTab />}
        {activeTab === 'templates' && <TemplatesTab />}
        {activeTab === 'transport' && <TransportTab />}
      </div>

    </div>
  );
}
