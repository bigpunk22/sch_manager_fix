/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { reportService } from '../services/reportService';
import * as Lucide from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function DashboardReportsTab() {
  const { data: kpis, isLoading: load1 } = reportService.useDashboardKPIs();
  const { data: financeTrends, isLoading: load2 } = reportService.useFinanceTrends();
  const { data: academicTrends, isLoading: load3 } = reportService.useAcademicTrends();

  if (load1 || load2 || load3) {
    return <div className="p-8 text-center text-slate-500">Compiling analytics...</div>;
  }

  const formatValue = (val: number | string, format: string) => {
    if (format === 'currency') return '$' + Number(val).toLocaleString();
    if (format === 'percentage') return val + '%';
    return Number(val).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold text-slate-800">Executive Dashboard Insights</h3>
        <p className="text-xs text-slate-500">High-level school performance indicators.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis?.map((kpi) => (
          <div key={kpi.id} className="bg-white border text-sm border-slate-200 p-5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">{kpi.label}</h4>
            <div className="flex items-end justify-between">
              <span className="text-2xl font-black text-slate-800 leading-none">{formatValue(kpi.value, kpi.format)}</span>
              <div className={`flex items-center gap-1 text-xs font-bold ${kpi.trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {kpi.trend >= 0 ? <Lucide.TrendingUp className="w-3 h-3" /> : <Lucide.TrendingDown className="w-3 h-3" />}
                {Math.abs(kpi.trend)}%
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
           <div className="mb-4">
             <h4 className="font-bold text-slate-800">Revenue vs. Expenses Pipeline</h4>
             <p className="text-[10px] text-slate-400 font-mono tracking-wide">Monthly Cashflow ($)</p>
           </div>
           <div className="h-64 w-full text-xs font-sans">
             <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financeTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <Tooltip wrapperClassName="text-xs font-sans" contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fillOpacity={1} fill="url(#colorRev)" />
                  <Area type="monotone" dataKey="expenses" stroke="#e11d48" fillOpacity={1} fill="url(#colorExp)" />
                </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
           <div className="mb-4">
             <h4 className="font-bold text-slate-800">Academic Score Progression</h4>
             <p className="text-[10px] text-slate-400 font-mono tracking-wide">Average Score Timeline (%)</p>
           </div>
           <div className="h-64 w-full text-xs font-sans">
             <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={academicTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="termId" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <YAxis domain={['dataMin - 5', 'dataMax + 5']} axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                  <Tooltip wrapperClassName="text-xs font-sans" contentStyle={{borderRadius: '8px', border: '1px solid #e2e8f0'}} />
                  <Area type="monotone" dataKey="averageScore" stroke="#059669" fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>
      </div>
    </div>
  );
}
