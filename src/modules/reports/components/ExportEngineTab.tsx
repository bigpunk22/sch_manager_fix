/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { reportService } from '../services/reportService';
import * as Lucide from 'lucide-react';

export default function ExportEngineTab() {
  const [reportType, setReportType] = useState('finance');
  const [format, setFormat] = useState('pdf');
  const [feedback, setFeedback] = useState('');

  const exportMutation = reportService.useExportReport();

  const handleExport = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    exportMutation.mutate({ reportType, format }, {
      onSuccess: (fakeUrl) => {
        setFeedback(`Export generated successfully! Ready for download.`);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-slate-800">Report Export Engine</h3>
        <p className="text-xs text-slate-500">Compile aggregated data and export into readable formats.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleExport} className="bg-white border text-sm border-slate-200 p-6 rounded-xl shadow-sm flex flex-col gap-6">
          <h4 className="font-bold text-slate-800 border-b pb-2">Generate Report File</h4>
          
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Target Ledger / Insight Category</label>
            <div className="space-y-2">
              {[
                { id: 'finance', label: 'Financial Summaries & Ledger', icon: Lucide.Landmark },
                { id: 'academic', label: 'Academic Term Grades', icon: Lucide.GraduationCap },
                { id: 'attendance', label: 'Attendance Registers', icon: Lucide.UserCheck },
                { id: 'transport', label: 'Transport Billing Arrays', icon: Lucide.Bus },
              ].map(opt => (
                <label key={opt.id} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${reportType === opt.id ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'}`}>
                  <input type="radio" name="reportType" value={opt.id} checked={reportType === opt.id} onChange={() => setReportType(opt.id)} className="hidden" />
                  <opt.icon className={`w-4 h-4 ${reportType === opt.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span className="font-bold text-xs">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
             <label className="block text-xs font-bold text-slate-700 mb-2">Export Data Format</label>
             <div className="flex gap-4">
                {[
                  { id: 'pdf', label: 'PDF Document' },
                  { id: 'csv', label: 'CSV Spreadsheet' },
                  { id: 'xlsx', label: 'Excel (XLSX)' }
                ].map(fmt => (
                  <label key={fmt.id} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="format" value={fmt.id} checked={format === fmt.id} onChange={() => setFormat(fmt.id)} className="text-indigo-600 focus:ring-indigo-500" />
                    <span className="text-xs font-bold text-slate-700">{fmt.label}</span>
                  </label>
                ))}
             </div>
          </div>

          {feedback && (
             <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-lg text-xs font-bold flex flex-col gap-2 relative">
               <span className="flex items-center gap-2"><Lucide.CheckCircle className="w-4 h-4" /> {feedback}</span>
             </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex justify-end">
             <button type="submit" disabled={exportMutation.isPending} className="bg-slate-900 text-white font-bold text-sm px-6 py-2.5 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center gap-2">
               {exportMutation.isPending ? <Lucide.RefreshCw className="w-4 h-4 animate-spin" /> : <Lucide.Download className="w-4 h-4" />}
               <span>{exportMutation.isPending ? 'Compiling Report...' : 'Compile Export File'}</span>
             </button>
          </div>
        </form>

        <div className="bg-slate-50 rounded-xl border border-dashed border-slate-300 p-6 flex flex-col justify-center items-center text-center">
            <Lucide.FileStack className="w-16 h-16 text-slate-300 mb-4" />
            <h4 className="font-bold text-slate-700 mb-1">Export Instructions</h4>
            <p className="text-xs text-slate-500 mb-4 px-8">
              Select the data module you wish to export, pick your preferred format, and compile. 
              The resulting file respects current session constraints and data security roles.
            </p>
            <div className="bg-white px-4 py-2 border border-slate-200 rounded-full text-[10px] font-mono text-slate-400 capitalize inline-block shadow-sm">
              Note: PDFs include static charts and graphs
            </div>
        </div>
      </div>
    </div>
  );
}
