/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useMessageHistory, useCancelMessage } from '../hooks/useCommunication';
import { CommunicationFilters, CommunicationChannel, RecipientGroup, DeliveryStatus } from '../types';

interface Props {
  schoolId: string;
}

/**
 * MessageHistoryShell - Structural audit ledger displaying transaction logs and processing queues.
 * Serves as an interactive supervisor element with filtering matrices and manual cancellation controls.
 */
export function MessageHistoryShell({ schoolId }: Props): React.ReactElement {
  // Query Filters state
  const [filters, setFilters] = useState<CommunicationFilters>({
    channel: undefined,
    group: undefined,
    status: undefined,
  });

  // Query communication queue elements through React Query hook
  const { messages, isLoading, isError, error, isRefetching } = useMessageHistory(schoolId, filters);
  const cancelMutation = useCancelMessage(schoolId);

  // Filter clear action
  const handleClearFilters = () => {
    setFilters({
      channel: undefined,
      group: undefined,
      status: undefined,
    });
  };

  // Triggers cancellation mutation of scheduled posts
  const handleCancelScheduled = async (id: string) => {
    try {
      await cancelMutation.mutateAsync(id);
    } catch (err) {
      console.error('[CANCEL MESSAGE MUTATION EXCEPTION] Failed to remove message from cron pool:', err);
    }
  };

  // Helper styles mapping status structures
  const getStatusColor = (status: DeliveryStatus) => {
    switch (status) {
      case DeliveryStatus.SENT:
        return 'text-emerald-700 bg-emerald-100 border-emerald-300';
      case DeliveryStatus.FAILED:
        return 'text-rose-700 bg-rose-100 border-rose-300';
      case DeliveryStatus.SCHEDULED:
        return 'text-amber-700 bg-amber-100 border-amber-300';
      case DeliveryStatus.QUEUED:
        return 'text-blue-700 bg-blue-100 border-blue-300';
      default:
        return 'text-slate-700 bg-slate-100 border-slate-300';
    }
  };

  return (
    <div id="comms_message_history_shell" className="border border-slate-300 p-4 rounded bg-slate-50 space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h4 className="text-sm font-bold font-mono text-slate-800 uppercase">
            Structural Controller: Transmission Ledger & Queue Supervisor
          </h4>
          <p className="text-xs text-slate-500 leading-normal">
            Verifies transactional compliance records and delivery logs mapped to `public.communication_history`.
          </p>
        </div>
        {isRefetching && (
          <span className="text-[10px] bg-slate-900 text-white font-mono rounded px-2 py-0.5 animate-pulse">
            Queues Poll Syncing
          </span>
        )}
      </div>

      {/* Grid: Reporting Metrics Aggregation Panel */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
        <div className="bg-white p-2 border rounded border-slate-200">
          <span className="text-slate-400 block uppercase">Captured Feed</span>
          <span className="text-sm font-bold text-slate-700">{messages.length} Records</span>
        </div>
        <div className="bg-white p-2 border rounded border-slate-200">
          <span className="text-slate-400 block uppercase">Scheduled Deferred</span>
          <span className="text-sm font-bold text-amber-600">
            {messages.filter((m) => m.status === DeliveryStatus.SCHEDULED).length} Pending
          </span>
        </div>
        <div className="bg-white p-2 border rounded border-slate-200">
          <span className="text-slate-400 block uppercase">In Queue Run</span>
          <span className="text-sm font-bold text-blue-600">
            {messages.filter((m) => m.status === DeliveryStatus.QUEUED).length} Running
          </span>
        </div>
        <div className="bg-white p-2 border rounded border-slate-200">
          <span className="text-slate-400 block uppercase">Transmission Anomalies</span>
          <span className="text-sm font-bold text-rose-600">
            {messages.filter((m) => m.status === DeliveryStatus.FAILED).length} Bounces
          </span>
        </div>
      </div>

      {/* Filter matrix */}
      <div className="bg-slate-100 p-2.5 rounded border border-slate-200 space-y-2 text-xs">
        <span className="font-bold text-slate-600 block uppercase tracking-wide text-[10px]">
          Execution Filters
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Channel Selector */}
          <div>
            <select
              value={filters.channel || ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  channel: (e.target.value as CommunicationChannel) || undefined,
                })
              }
              className="w-full border p-1 bg-white rounded text-xs"
            >
              <option value="">-- Support All Channels --</option>
              <option value={CommunicationChannel.EMAIL}>Email Only</option>
              <option value={CommunicationChannel.SMS}>SMS (Short Messages)</option>
              <option value={CommunicationChannel.IN_APP}>In-App Portal Entries</option>
            </select>
          </div>

          {/* Group Selector */}
          <div>
            <select
              value={filters.group || ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  group: (e.target.value as RecipientGroup) || undefined,
                })
              }
              className="w-full border p-1 bg-white rounded text-xs"
            >
              <option value="">-- Support All Recipients --</option>
              <option value={RecipientGroup.PARENTS}>Parents & Legal Guardians</option>
              <option value={RecipientGroup.TEACHERS}>Academic Faculty</option>
              <option value={RecipientGroup.STUDENTS}>Enrolled Students</option>
              <option value={RecipientGroup.STAFF}>Administrative Operations</option>
            </select>
          </div>

          {/* Status Selector */}
          <div>
            <select
              value={filters.status || ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  status: (e.target.value as DeliveryStatus) || undefined,
                })
              }
              className="w-full border p-1 bg-white rounded text-xs"
            >
              <option value="">-- Support All Statuses --</option>
              <option value={DeliveryStatus.SCHEDULED}>Scheduled (Delayed Queue)</option>
              <option value={DeliveryStatus.QUEUED}>Queued (Pending Worker)</option>
              <option value={DeliveryStatus.SENT}>Sent Successfully</option>
              <option value={DeliveryStatus.FAILED}>Delivery Failed (Retry Required)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearFilters}
          className="text-[10px] text-slate-500 underline font-mono cursor-pointer hover:text-slate-800"
        >
          Reset Filters Matrix
        </button>
      </div>

      {/* Chronological Table Grid */}
      <div className="space-y-2">
        {isLoading && (
          <div className="text-xs text-slate-400 font-mono p-4 text-center">
            Parsing transactional dispatch ledgers...
          </div>
        )}

        {isError && (
          <div className="text-xs text-red-500 font-mono p-4 text-center">
            System Failure loading historical queue datasets. Trace: {error?.message}
          </div>
        )}

        {!isLoading && !isError && messages.length === 0 && (
          <p className="text-xs text-slate-500 text-center py-4 bg-white border rounded">
            No pipeline records currently matched. Push messages to the queue using the dispatcher form.
          </p>
        )}

        {!isLoading && !isError && messages.length > 0 && (
          <div className="border border-slate-200 rounded overflow-hidden max-h-96 overflow-y-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-200 border-b border-slate-300 font-mono text-[10px] text-slate-700">
                  <th className="p-2 border-r border-slate-300">Recipient/Group</th>
                  <th className="p-2 border-r border-slate-300">Route</th>
                  <th className="p-2 border-r border-slate-300">Message Content Payload</th>
                  <th className="p-2 border-r border-slate-300">Lifecycle State</th>
                  <th className="p-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white text-slate-700 font-sans">
                {messages.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 text-[11px]">
                    {/* Recipient Profile */}
                    <td className="p-2 border-r border-slate-200 font-mono space-y-1">
                      <span className="font-bold text-slate-800 block">{item.recipientId}</span>
                      <span className="text-[9px] bg-slate-100 border border-slate-200 px-1 rounded uppercase">
                        {item.recipientGroup}
                      </span>
                    </td>

                    {/* Channel */}
                    <td className="p-2 border-r border-slate-200 font-mono">
                      <span className="block font-bold text-slate-600 uppercase text-[10px]">
                        {item.channel}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {new Date(item.createdAt).toLocaleTimeString()}
                      </span>
                    </td>

                    {/* Content Payloads */}
                    <td className="p-2 border-r border-slate-300 font-mono space-y-1">
                      {item.subject && (
                        <p className="font-bold text-slate-800 text-[10px] max-w-xs truncate">
                          Subject: {item.subject}
                        </p>
                      )}
                      <p className="text-slate-600 line-clamp-2 leading-relaxed text-[10px] break-all max-w-sm">
                        {item.body}
                      </p>
                      {item.scheduledFor && (
                        <p className="text-[9.5px] text-amber-700 font-semibold">
                          Scheduled: {new Date(item.scheduledFor).toLocaleString()}
                        </p>
                      )}
                      {item.sentAt && (
                        <p className="text-[9.5px] text-emerald-700 font-semibold">
                          Dispatched: {new Date(item.sentAt).toLocaleString()}
                        </p>
                      )}
                      {item.errorMessage && (
                        <p className="text-[9px] text-rose-600 bg-rose-50 border border-rose-200 p-1 rounded">
                          <strong>Bounced Log:</strong> {item.errorMessage}
                        </p>
                      )}
                    </td>

                    {/* Status Code Layout */}
                    <td className="p-2 border-r border-slate-200 font-mono text-center">
                      <span
                        className={`inline-block text-[9px] font-bold border rounded px-1.5 py-0.5 uppercase tracking-wider ${getStatusColor(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    {/* Dynamic Cancellations for pending/delayed entries */}
                    <td className="p-2 text-right">
                      {item.status === DeliveryStatus.SCHEDULED && (
                        <button
                          type="button"
                          disabled={cancelMutation.isPending}
                          onClick={() => handleCancelScheduled(item.id)}
                          className="bg-rose-50 hover:bg-rose-150 border border-rose-300 text-rose-700 text-[9.5px] font-mono px-2 py-0.5 rounded cursor-pointer disabled:opacity-50"
                        >
                          Revoke Queue Run
                        </button>
                      )}
                      {item.status !== DeliveryStatus.SCHEDULED && (
                        <span className="text-[9px] text-slate-400 font-mono">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
