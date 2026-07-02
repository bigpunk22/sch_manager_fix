/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SendMessageFormShell } from './SendMessageFormShell';
import { TemplateManagerShell } from './TemplateManagerShell';
import { MessageHistoryShell } from './MessageHistoryShell';

interface Props {
  schoolId: string;
}

/**
 * CommunicationOverviewShell - Dashboard orchestrator summarizing and hosting communication systems.
 * Provides tabs to cycle cleanly between the message composer, layout templates, and delivery logs.
 */
export function CommunicationOverviewShell({ schoolId }: Props): React.ReactElement {
  // Tabs for sub-component navigation within the workspace
  const [activeTab, setActiveTab] = useState<'DISPATCH' | 'TEMPLATES' | 'HISTORY'>('DISPATCH');

  return (
    <div
      id="communication_overview_orchestrator"
      className="border border-slate-300 p-6 rounded bg-white space-y-6 max-w-7xl mx-auto shadow-sm"
    >
      <div>
        <h2 className="text-lg font-bold font-mono text-slate-800 uppercase tracking-tight">
          Enterprise Communications Interface & Core Queue Portal
        </h2>
        <p className="text-xs text-slate-500 max-w-2xl font-sans mt-1">
          This panel is a structural preview of the communication sub-system, demonstrating decoupled delivery
          queues, scheduled triggers, failure audits, and multi-tenant isolation.
        </p>
      </div>

      {/* Tabs navigation for architectural modularization */}
      <div className="flex font-mono text-xs border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('DISPATCH')}
          className={`px-4 py-2 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'DISPATCH'
              ? 'border-slate-800 text-slate-800 bg-slate-50'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Draft & Queue Dispatcher
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('TEMPLATES')}
          className={`px-4 py-2 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'TEMPLATES'
              ? 'border-slate-800 text-slate-800 bg-slate-50'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Dynamic Blueprint Templates
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('HISTORY')}
          className={`px-4 py-2 border-b-2 font-bold cursor-pointer transition-all ${
            activeTab === 'HISTORY'
              ? 'border-slate-800 text-slate-800 bg-slate-50'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Audit Ledger & Delivery History
        </button>
      </div>

      {/* Dynamic Tab Render Area */}
      <div className="pt-2">
        {activeTab === 'DISPATCH' && <SendMessageFormShell schoolId={schoolId} />}
        {activeTab === 'TEMPLATES' && <TemplateManagerShell schoolId={schoolId} />}
        {activeTab === 'HISTORY' && <MessageHistoryShell schoolId={schoolId} />}
      </div>
    </div>
  );
}
