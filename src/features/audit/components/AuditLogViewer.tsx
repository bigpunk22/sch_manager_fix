/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAuditLogs } from '../hooks/useAuditLogs';
import { AuditAction, AuditLogFilters } from '../types';

/**
 * AuditLogViewer
 * 
 * A workspace component that displays the immutable audit logging compliance ledger.
 * This component focuses on data-flow architecture, structural layout, and compliance traceability.
 * Designed to show SOC2 regulatory parameters, active trigger points, and real-time ledger outputs.
 */
export function AuditLogViewer(): React.ReactElement {
  // Filters state to query the backend compliance service
  const [filters, setFilters] = useState<AuditLogFilters>({
    action: undefined,
    entityName: '',
    userId: '',
  });

  // Selected Log state for inspecting detail properties (JSON metadata view)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  // Fetch real-time logs using the modular React Query hook
  const { data: logs = [], isLoading, error } = useAuditLogs(filters);

  // Filter actions options
  const actionOptions = Object.values(AuditAction);

  return (
    <div className="space-y-6">
      {/* SECTION: Compliance Ledger & Security Controls Statement */}
      <div className="bg-slate-900 text-white p-6 rounded-lg shadow-sm border border-slate-800">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">
            SOC2 Compliance & Change Auditing Center
          </h2>
          <p className="text-sm text-slate-300 max-w-4xl leading-relaxed">
            This module provides a secure, immutable ledger of all critical lifecycle modifications. 
            All actions recorded dynamically via our Double-Dispatch pattern are anchored with strict 
            PostgreSQL triggers that reject edit or delete operations, ensuring the audit database is 
            entirely append-only.
          </p>
        </div>

        {/* Highlight of Immutability Controls  */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-800 font-mono text-xs text-slate-400">
          <div className="bg-slate-950 p-3 rounded">
            <span className="text-emerald-400 font-bold block mb-1">● TRIGGERS ENABLED</span>
            Deny updates/deletes in RLS & database.
          </div>
          <div className="bg-slate-950 p-3 rounded">
            <span className="text-blue-400 font-bold block mb-1">✔ SCHEMA COMPLIANCE</span>
            Tracking Actor ID, IP Address, payload changes.
          </div>
          <div className="bg-slate-950 p-3 rounded">
            <span className="text-purple-400 font-bold block mb-1">⇅ DUAL DISPATCH</span>
            Direct Supabase writes with local storage resiliency.
          </div>
        </div>
      </div>

      {/* SECTION: Ledger Query & Filter Form Controls */}
      <div className="bg-white p-4 rounded-lg border border-slate-200">
        <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">
          Query Filters
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Action Filter */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Compliance Action</label>
            <select
              value={filters.action || ''}
              onChange={(e) => setFilters({ ...filters, action: e.target.value as AuditAction || undefined })}
              className="w-full text-sm bg-slate-50 border border-slate-300 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-slate-500"
            >
              <option value="">-- All Actions --</option>
              {actionOptions.map((act) => (
                <option key={act} value={act}>{act}</option>
              ))}
            </select>
          </div>

          {/* Entity Name Filter */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Entity/Table Name</label>
            <input
              type="text"
              placeholder="e.g. students, invoices"
              value={filters.entityName || ''}
              onChange={(e) => setFilters({ ...filters, entityName: e.target.value })}
              className="w-full text-sm bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-slate-500"
            />
          </div>

          {/* User ID / Actor Filter */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Actor (User UUID/ID)</label>
            <input
              type="text"
              placeholder="Filter by Actor"
              value={filters.userId || ''}
              onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
              className="w-full text-sm bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-slate-500"
            />
          </div>
        </div>
      </div>

      {/* SECTION: Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
          <span className="text-sm font-semibold text-slate-700">Chronological Compliance Feed</span>
          <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full font-mono">
            {logs.length} entries loaded
          </span>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="p-8 text-center text-sm text-slate-400 font-mono">
            Synchronizing compliance records from the secure vault...
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="p-8 text-center text-sm text-red-500 font-mono bg-red-50">
            Error syncing with the audit engine: {error.message}
          </div>
        )}

        {/* Empty List State */}
        {!isLoading && !error && logs.length === 0 && (
          <div className="p-12 text-center text-sm text-slate-400 leading-normal">
            No compliance audit logs match the current telemetry filter settings.
            <p className="text-xs text-slate-300 mt-1">Generate a student, invoice, role change, or attendance register to write a record.</p>
          </div>
        )}

        {/* Logs Table */}
        {!isLoading && !error && logs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200 uppercase font-semibold font-mono tracking-wider">
                  <th className="p-3">Timestamp / IP</th>
                  <th className="p-3">Compliance Action</th>
                  <th className="p-3">Target Entity</th>
                  <th className="p-3">Actor ID</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {logs.map((log) => {
                  const isExpanded = selectedLogId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-50 font-sans">
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-medium text-slate-900 block">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{log.ipAddress}</span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="inline-flex bg-slate-200 text-slate-800 font-mono text-[10px] px-2 py-1 rounded-sm uppercase tracking-wide">
                            {log.action}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap font-mono text-[11px]">
                          <span className="font-bold text-slate-600 block">{log.entityName}</span>
                          <span className="text-slate-400">{log.entityId}</span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-slate-500">
                          {log.userId}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedLogId(isExpanded ? null : log.id)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-mono text-[10px] px-2 py-1 rounded"
                          >
                            {isExpanded ? 'Collapse' : 'Inspect Payload'}
                          </button>
                        </td>
                      </tr>

                      {/* Detailed inspection pane (JSON delta) */}
                      {isExpanded && (
                        <tr className="bg-slate-50">
                          <td colSpan={5} className="p-4 border-t border-b border-slate-200">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1 tracking-wider font-mono">
                                  Captured User Agent
                                </span>
                                <div className="p-2.5 bg-white border border-slate-200 rounded text-slate-600 font-mono text-[10px] break-all leading-normal">
                                  {log.userAgent || 'Not captured'}
                                </div>
                              </div>
                              <div>
                                <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1 tracking-wider font-mono">
                                  State Modification payload (Delta payload)
                                </span>
                                <pre className="p-2.5 bg-slate-900 text-slate-200 border border-slate-950 rounded text-[10px] font-mono overflow-auto max-h-48 leading-relaxed">
                                  {JSON.stringify({ oldValue: log.oldValue, newValue: log.newValue }, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
