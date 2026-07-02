/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { reportService } from '../services/reportService';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export default function AcademicReportsTab() {
  const { data: attendanceStats, isLoading: loadingAtt } = reportService.useAttendanceStats();
  const { data: academicTrends, isLoading: loadingAcad } = reportService.useAcademicTrends();

  if (loadingAtt || loadingAcad) {
    return <div className="p-8 text-center text-slate-500">Generating Academic & Attendance Arrays...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-slate-800">Academic & Attendance Profiling</h3>
        <p className="text-xs text-slate-500">Analyze class-level performance and absence tracks.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="mb-4">
          <h4 className="font-bold text-slate-800">Attendance Distribution by Class Level</h4>
          <p className="text-[10px] text-slate-400 font-mono tracking-wide">Present vs Absent Rate (%)</p>
        </div>
        <div className="h-72 w-full text-xs font-sans">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={attendanceStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="classLevel" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
              <Tooltip cursor={{fill: '#f8fafc'}} wrapperClassName="text-xs font-sans" contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0'}} />
              <Legend iconType="circle" wrapperStyle={{fontSize: '10px'}} />
              <Bar dataKey="presentRate" name="Presence Rate" stackId="a" fill="#0ea5e9" radius={[0, 0, 4, 4]} />
              <Bar dataKey="absentRate" name="Absence Rate" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 font-bold text-slate-700">
          Historical Term Matrices
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-white border-b border-slate-100 text-xs uppercase tracking-widest font-bold text-slate-500">
              <tr>
                <th className="px-6 py-3">Academic Term</th>
                <th className="px-6 py-3 text-right">Aggregated Avg Score</th>
                <th className="px-6 py-3 text-right">Pass Rate</th>
                <th className="px-6 py-3 text-center">Status Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {academicTrends?.map(term => (
                <tr key={term.termId} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-bold text-slate-800">{term.termName}</td>
                  <td className="px-6 py-4 text-right font-mono text-slate-600">{term.averageScore.toFixed(1)}%</td>
                  <td className="px-6 py-4 text-right font-mono text-slate-600">{term.passRate.toFixed(1)}%</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${term.passRate >= 85 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {term.passRate >= 85 ? 'Healthy' : 'Needs Review'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
