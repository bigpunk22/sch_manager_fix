/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useSendMessage, useMessageTemplates } from '../hooks/useCommunication';
import { CommunicationChannel, RecipientGroup } from '../types';

interface Props {
  schoolId: string;
}

/**
 * SendMessageFormShell - Structural architecture component representing outbound queuing workflows.
 * This does not render stylized layouts; it frames data inputs, dynamic template injection, and validation loops.
 */
export function SendMessageFormShell({ schoolId }: Props): React.ReactElement {
  const { templates } = useMessageTemplates(schoolId);
  const sendMessageMutation = useSendMessage(schoolId);

  // Form states tracking dynamic data payloads
  const [selectedChannel, setSelectedChannel] = useState<CommunicationChannel>(CommunicationChannel.EMAIL);
  const [recipientGroup, setRecipientGroup] = useState<RecipientGroup>(RecipientGroup.PARENTS);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [scheduledFor, setScheduledFor] = useState<string>('');
  const [recipientId, setRecipientId] = useState<string>('rec_student_parent_01');

  // Triggered when selecting a pre-existing template to automatically set default parameters
  const handleTemplateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const templateId = e.target.value;
    setSelectedTemplateId(templateId);

    const template = templates.find((t) => t.id === templateId);
    if (template) {
      setSelectedChannel(template.channel);
      setSubject(template.subject || '');
      setBody(template.body);
    }
  };

  // Submit action calling the API/React Query hook
  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await sendMessageMutation.mutateAsync({
        senderId: 'usr_admin_001', // Active session actor context (e.g. current principal/admin)
        recipientId,
        recipientGroup,
        channel: selectedChannel,
        subject: selectedChannel === CommunicationChannel.EMAIL ? subject : undefined,
        body,
        templateId: selectedTemplateId || undefined,
        scheduledFor: scheduledFor || undefined,
      });

      // Clear input fields on successful queuing dispatch
      setSubject('');
      setBody('');
      setScheduledFor('');
      setSelectedTemplateId('');
    } catch (err) {
      console.error('[COMMUNICATION FORM EXCEPTION] Failed to pipeline dispatch request:', err);
    }
  };

  return (
    <div id="comms_form_structural_shell" className="border border-slate-300 p-4 rounded bg-slate-50 space-y-4">
      <div>
        <h4 className="text-sm font-bold font-mono text-slate-800 uppercase">
          Structural Controller: Outbound Communication Dispatch Form
        </h4>
        <p className="text-xs text-slate-500 leading-normal">
          Interactions in this component map directly to database-backed message queues (`public.communication_history`).
        </p>
      </div>

      <form onSubmit={handleSubmitMessage} className="space-y-3 text-xs">
        {/* Row 1: Channel & Recipient Classifications */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Target Channel</label>
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value as CommunicationChannel)}
              className="border p-1 w-full rounded bg-white"
            >
              <option value={CommunicationChannel.EMAIL}>Email Transaction Channel</option>
              <option value={CommunicationChannel.SMS}>SMS (Short Messaging Service)</option>
              <option value={CommunicationChannel.IN_APP}>In-App Portal Push Notification</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Recipient Classification Roster</label>
            <select
              value={recipientGroup}
              onChange={(e) => setRecipientGroup(e.target.value as RecipientGroup)}
              className="border p-1 w-full rounded bg-white"
            >
              <option value={RecipientGroup.PARENTS}>Parents & Legal Guardians</option>
              <option value={RecipientGroup.TEACHERS}>Teaching / Academic Staff</option>
              <option value={RecipientGroup.STUDENTS}>Enrolled Students List</option>
              <option value={RecipientGroup.STAFF}>Administrative / Non-Academic Staff</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Target Account ID (Dummy UUID)</label>
            <input
              type="text"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              placeholder="e.g. parent_uuid_9921"
              required
              className="border p-1 w-full rounded bg-white"
            />
          </div>
        </div>

        {/* Row 2: Template Injection Selector */}
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Inject Preconfigured Layout Template</label>
          <select
            value={selectedTemplateId}
            onChange={handleTemplateChange}
            className="border p-1 w-full rounded bg-white"
          >
            <option value="">-- No Template Override / Custom Message Draft --</option>
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                [{tpl.channel}] {tpl.name}
              </option>
            ))}
          </select>
        </div>

        {/* Row 3: Standard Email Subject Headers */}
        {selectedChannel === CommunicationChannel.EMAIL && (
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Message Subject Routing Header</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter subject header line"
              required={selectedChannel === CommunicationChannel.EMAIL}
              className="border p-1 w-full rounded bg-white"
            />
          </div>
        )}

        {/* Row 4: Body Core Textarea */}
        <div>
          <label className="block font-semibold text-slate-600 mb-1">Content Body Payload</label>
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Introduce content markdown or SMS format. Placeholders like {{student_name}} or {{balance}} will interpolate on dispatch."
            required
            className="border p-1 w-full rounded bg-white font-mono"
          />
        </div>

        {/* Row 5: Scheduled Deferred Routing Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">
              Deferred Time Gateway (Schedule Dispatch)
            </label>
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className="border p-1 w-full rounded bg-white"
            />
            <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
              Ignore for immediate queue push execution.
            </span>
          </div>

          <div className="flex items-end justify-end">
            <button
              type="submit"
              disabled={sendMessageMutation.isPending}
              className="bg-slate-800 hover:bg-slate-900 text-white font-mono font-bold py-1.5 px-4 rounded w-full md:w-auto text-center cursor-pointer disabled:opacity-50"
            >
              {sendMessageMutation.isPending ? 'Enqueuing Message Packet...' : 'Dispatch Outbound Route'}
            </button>
          </div>
        </div>

        {/* Loading and Error Feedback Flags */}
        {sendMessageMutation.isSuccess && (
          <div className="p-2 bg-emerald-50 text-emerald-800 font-mono rounded text-[11px] border border-emerald-200">
            Success: Message transaction registered. Message ID: {sendMessageMutation.data?.id} (Status:{' '}
            {sendMessageMutation.data?.status})
          </div>
        )}
        {sendMessageMutation.isError && (
          <div className="p-2 bg-rose-50 text-rose-800 font-mono rounded text-[11px] border border-rose-200">
            Error: {sendMessageMutation.error?.message || 'Queuing exception occurred.'}
          </div>
        )}
      </form>
    </div>
  );
}
