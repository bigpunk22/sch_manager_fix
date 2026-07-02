/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useMessageTemplates } from '../hooks/useCommunication';
import { CommunicationChannel } from '../types';

interface Props {
  schoolId: string;
}

/**
 * TemplateManagerShell - Structural database template registry controller.
 * Manages CRUD operations and validation rules for multi-channel notification contexts.
 */
export function TemplateManagerShell({ schoolId }: Props): React.ReactElement {
  // Leverage custom react query hook
  const { templates, isLoading, isError, error, createTemplate, isCreating } = useMessageTemplates(schoolId);

  // Form input hooks
  const [name, setName] = useState<string>('');
  const [channel, setChannel] = useState<CommunicationChannel>(CommunicationChannel.EMAIL);
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [commaVariables, setCommaVariables] = useState<string>('student_name, outstanding_bill');

  // Triggers dynamic write to communication_templates database schema
  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();

    // Split comma delimited variable tags to dynamic string arrays
    const variables = commaVariables
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    try {
      await createTemplate({
        name,
        channel,
        subject: channel === CommunicationChannel.EMAIL ? subject : undefined,
        body,
        variables,
      });

      // Clear local states
      setName('');
      setSubject('');
      setBody('');
      setCommaVariables('student_name, outstanding_bill');
    } catch (err) {
      console.error('[TEMPLATE CRREATION EXCEPTION] Could not submit template profile:', err);
    }
  };

  return (
    <div id="comms_template_manager_shell" className="border border-slate-300 p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h4 className="text-sm font-bold font-mono text-slate-800 uppercase">
          Structural Controller: Parameterized Template Manager
        </h4>
        <p className="text-xs text-slate-500 leading-normal">
          Defines custom layout constructs. These entries are fully isolated by `school_id` tenant boundaries in PostgreSQL.
        </p>
      </div>

      {/* Form Section: Create New Template Profile */}
      <form onSubmit={handleCreateTemplate} className="space-y-3 text-xs border-b border-slate-200 pb-4">
        <h5 className="font-semibold text-slate-700">Add New Parameterized Configuration</h5>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Friendly Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Attendance Absence Alert"
              required
              className="border p-1 w-full rounded bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Channel Route Map</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as CommunicationChannel)}
              className="border p-1 w-full rounded bg-white"
            >
              <option value={CommunicationChannel.EMAIL}>Email Template Profile</option>
              <option value={CommunicationChannel.SMS}>SMS (Short Message Layout)</option>
              <option value={CommunicationChannel.IN_APP}>In-App Portal Push Format</option>
            </select>
          </div>
        </div>

        {channel === CommunicationChannel.EMAIL && (
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Email Subject Header Line</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Notification: Student Absence Flagged"
              required={channel === CommunicationChannel.EMAIL}
              className="border p-1 w-full rounded bg-white"
            />
          </div>
        )}

        <div>
          <label className="block font-semibold text-slate-600 mb-1">Content Blueprint (Supports JSON Placeholders)</label>
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="e.g. Hello {{parent_name}}, student {{student_name}} was reported absent today."
            required
            className="border p-1 w-full rounded bg-white font-mono"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-600 mb-1">
            Accept Variable Tokens (Comma Separated Keys)
          </label>
          <input
            type="text"
            value={commaVariables}
            onChange={(e) => setCommaVariables(e.target.value)}
            placeholder="student_name, parent_name, class_name"
            className="border p-1 w-full rounded bg-white font-mono"
          />
          <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
            Used by distribution orchestrators to align field substitutions prior to transmission.
          </span>
        </div>

        <button
          type="submit"
          disabled={isCreating}
          className="bg-slate-800 hover:bg-slate-900 text-white font-mono text-xs py-1 px-3 rounded cursor-pointer disabled:opacity-50"
        >
          {isCreating ? 'Structuring Template...' : 'Save Template Configuration'}
        </button>
      </form>

      {/* Roster Section: Load database records */}
      <div className="space-y-2">
        <h5 className="font-semibold text-slate-700 text-xs">Active Registered Templates</h5>

        {isLoading && (
          <div className="text-xs text-slate-400 font-mono">
            Synchronizing message configurations from multi-tenant vault...
          </div>
        )}

        {isError && (
          <div className="text-xs text-red-500 font-mono">
            Fatal: Failed to load templates. Context trace: {error?.message}
          </div>
        )}

        {!isLoading && !isError && templates.length === 0 && (
          <p className="text-xs text-slate-400 italic">No communication templates registered for this school.</p>
        )}

        {!isLoading && !isError && templates.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
            {templates.map((tpl) => (
              <div key={tpl.id} className="border border-slate-200 bg-white p-2 rounded-sm space-y-1 font-mono">
                <div className="flex justify-between items-center text-slate-800 font-bold">
                  <span>{tpl.name}</span>
                  <span className="text-[9px] bg-slate-200 text-slate-600 px-1 rounded uppercase">
                    {tpl.channel}
                  </span>
                </div>
                {tpl.subject && (
                  <p className="text-[10px] text-slate-500 truncate">
                    <strong>Subject:</strong> {tpl.subject}
                  </p>
                )}
                <div className="bg-slate-50 p-1 border text-slate-600 rounded text-[10px] break-all max-h-16 overflow-y-auto">
                  {tpl.body}
                </div>
                <div className="text-[9px] text-slate-400">
                  <strong>Expected Tokens:</strong> {tpl.variables.join(', ') || 'None'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
