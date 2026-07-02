/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { setupService } from '../services/setupService';
import { SchoolIdentity, SchoolType } from '../types';
import { PermissionGuard } from '../../../permissions';
import * as Lucide from 'lucide-react';

export default function IdentityConfig() {
  const { data: identity, isLoading } = setupService.useIdentity();
  const updateIdentityMutation = setupService.useUpdateIdentity();

  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [currency, setCurrency] = useState('');
  const [timezone, setTimezone] = useState('');
  const [schoolType, setSchoolType] = useState<SchoolType>('k12');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (identity) {
      setName(identity.name);
      setCountry(identity.country);
      setCurrency(identity.currency);
      setTimezone(identity.timezone);
      setSchoolType(identity.schoolType);
    }
  }, [identity]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
        <span>Syncing Core Identity fields...</span>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: SchoolIdentity = {
      name,
      country,
      currency,
      timezone,
      schoolType,
    };

    updateIdentityMutation.mutate(payload, {
      onSuccess: () => {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4500);
      },
    });
  };

  const countries = ['United States', 'United Kingdom', 'Canada', 'Australia', 'Nigeria', 'Ghana', 'SaaS Virtual Zone'];
  const currencies = ['USD ($)', 'GBP (£)', 'CAD ($)', 'AUD ($)', 'NGN (₦)', 'GHS (₵)', 'EUR (€)'];
  const timezones = [
    'America/New_York (EST)',
    'Europe/London (GMT/BST)',
    'America/Toronto (EST/DST)',
    'Australia/Sydney (AEST)',
    'Africa/Lagos (WAT)',
    'Africa/Accra (GMT)',
    'Europe/Paris (CET)',
  ];

  return (
    <div className="space-y-6" id="identity_config_pane">
      
      {/* Toast state notifications replacing alert APIs */}
      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-850 rounded-xl flex items-center justify-between text-xs animate-fade-in shadow-xs" id="identity_success_toast">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>School Identity configuration ledger successfully updated during this active administrative turn.</span>
          </div>
          <button onClick={() => setSaveSuccess(false)} className="text-emerald-500 hover:text-emerald-700 font-bold ml-4">
            Close
          </button>
        </div>
      )}

      {/* Overview Block */}
      <div className="border border-slate-200 bg-white p-6 rounded-xl shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 uppercase font-mono tracking-wider">
          School Identity Settings
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Formulate general brand descriptions and localization parameters driving multi-tenant operations.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* School Name */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Official School Title Descriptor
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full mt-2 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
                required
              />
            </div>

            {/* School Type Selection */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Institutional Category
              </label>
              <select
                value={schoolType}
                onChange={(e) => setSchoolType(e.target.value as SchoolType)}
                className="w-full mt-2 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
              >
                <option value="primary">Primary Elementary</option>
                <option value="secondary">Secondary High School</option>
                <option value="k12">Comprehensive K-12</option>
                <option value="higher_end">Higher Education</option>
                <option value="technical">Technical Training Institute</option>
              </select>
            </div>

            {/* Country */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Operating Jurisdiction (Country)
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full mt-2 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
              >
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Currency */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                SaaS Invoicing Currency Basis
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full mt-2 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
              >
                {currencies.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </div>

            {/* Timezone */}
            <div className="md:col-span-2">
              <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Base System Timezone Anchor
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full mt-2 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:outline-indigo-500 bg-slate-50 font-medium"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Action and Permission Guarding limits */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-5 mt-6">
            <span className="text-[11px] text-slate-400 font-medium font-mono">
              Audit log verification matches: {identity?.schoolType.toUpperCase()} schema
            </span>
            <PermissionGuard
              permission="school.edit"
              fallback={
                <div className="text-[10px] font-mono text-rose-500 flex items-center gap-1.5 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg font-bold">
                  <Lucide.Lock className="w-3.5 h-3.5" />
                  <span>"school.edit" privilege needed to configure values.</span>
                </div>
              }
            >
              <button
                type="submit"
                disabled={updateIdentityMutation.isPending}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:bg-slate-350 select-none cursor-pointer"
              >
                {updateIdentityMutation.isPending ? 'Updating Credentials...' : 'Save Core Identity'}
              </button>
            </PermissionGuard>
          </div>
        </form>
      </div>

    </div>
  );
}
