import React, { useEffect, useState } from 'react';
import { usePlatform } from '../../../store';
import * as Lucide from 'lucide-react';
import { WizardData } from '../OnboardingWizard';

interface Props {
  data: WizardData['identity'];
  updateData: (d: WizardData['identity']) => void;
  onNext: () => void;
}

export default function Step1Identity({ data, updateData, onNext }: Props) {
  const { activeTenant, updateTenant } = usePlatform();
  const [isLocating, setIsLocating] = useState(true);

  // Normalizer helper maps matching IdentityConfig expected options
  const mapCountry = (c: string): string => {
    const lower = (c || '').toLowerCase();
    if (lower.includes('united kingdom') || lower.includes('uk') || lower.includes('gb') || lower.includes('britain') || lower.includes('england')) return 'United Kingdom';
    if (lower.includes('canada') || lower.includes('ca')) return 'Canada';
    if (lower.includes('australia') || lower.includes('au')) return 'Australia';
    if (lower.includes('nigeria') || lower.includes('ng')) return 'Nigeria';
    if (lower.includes('ghana') || lower.includes('gh')) return 'Ghana';
    if (lower.includes('france') || lower.includes('germany') || lower.includes('europe') || lower.includes('italy') || lower.includes('spain') || lower.includes('saas virtual')) return 'SaaS Virtual Zone';
    return 'United States';
  };

  const mapCurrency = (cur: string): string => {
    const lower = (cur || '').toLowerCase();
    if (lower.includes('gbp') || lower.includes('£')) return 'GBP (£)';
    if (lower.includes('cad') || (lower.includes('dollar') && lower.includes('canada'))) return 'CAD ($)';
    if (lower.includes('aud') || (lower.includes('dollar') && lower.includes('australia'))) return 'AUD ($)';
    if (lower.includes('ngn') || lower.includes('₦') || lower.includes('naira')) return 'NGN (₦)';
    if (lower.includes('ghs') || lower.includes('₵') || lower.includes('cedi')) return 'GHS (₵)';
    if (lower.includes('eur') || lower.includes('€')) return 'EUR (€)';
    return 'USD ($)';
  };

  const mapTimezone = (tz: string): string => {
    const lower = (tz || '').toLowerCase();
    if (lower.includes('london') || lower.includes('europe/london') || lower.includes('gmt') || lower.includes('bst')) return 'Europe/London (GMT/BST)';
    if (lower.includes('toronto') || (lower.includes('eastern') && lower.includes('canada'))) return 'America/Toronto (EST/DST)';
    if (lower.includes('sydney') || lower.includes('australia/sydney') || lower.includes('aest')) return 'Australia/Sydney (AEST)';
    if (lower.includes('lagos') || lower.includes('africa/lagos') || lower.includes('wat')) return 'Africa/Lagos (WAT)';
    if (lower.includes('accra') || lower.includes('gmt') || lower.includes('utc')) return 'Africa/Accra (GMT)';
    if (lower.includes('paris') || lower.includes('berlin') || lower.includes('europe/paris') || lower.includes('cet')) return 'Europe/Paris (CET)';
    return 'America/New_York (EST)';
  };

  useEffect(() => {
    const schoolName = data.name || activeTenant?.name || '';
    const nameLower = schoolName.toLowerCase();
    const isGhanaian = nameLower.includes('accra') || nameLower.includes('ghana');

    fetch('https://ipapi.co/json/')
      .then(res => res.json())
      .then(apiData => {
        const rawCountry = isGhanaian ? 'Ghana' : (apiData.country_name || data.country || 'United States');
        const rawTz = isGhanaian ? 'Africa/Accra (GMT)' : (apiData.timezone || data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
        const rawCur = isGhanaian ? 'GHS' : (apiData.currency || data.currency || 'USD');
        
        updateData({
          ...data,
          name: data.name || activeTenant?.name || '',
          country: mapCountry(rawCountry),
          timezone: mapTimezone(rawTz),
          currency: mapCurrency(rawCur),
        });
      })
      .catch(() => {
        // Fallback gracefully using JS system locales and normalize them
        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
        updateData({
          ...data,
          name: data.name || activeTenant?.name || '',
          country: mapCountry(isGhanaian ? 'Ghana' : (data.country || 'United States')),
          timezone: mapTimezone(isGhanaian ? 'Africa/Accra (GMT)' : (data.timezone || localTz)),
          currency: mapCurrency(isGhanaian ? 'GHS' : (data.currency || 'USD')),
        });
      })
      .finally(() => setIsLocating(false));
  }, []);

  const handleNext = () => {
    if (!data.name.trim()) return;
    updateTenant(activeTenant!.id, { name: data.name });
    onNext();
  };

  const allowedCurrencies = ['USD ($)', 'GBP (£)', 'CAD ($)', 'AUD ($)', 'NGN (₦)', 'GHS (₵)', 'EUR (€)'];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-extrabold text-slate-900">Let's personalize your workspace.</h2>
        <p className="text-slate-500 mt-2 text-lg">Set up your institution's core identity. This will appear on all reports and portals.</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">School Name <span className="text-red-500">*</span></label>
          <input type="text" value={data.name} onChange={e => updateData({ ...data, name: e.target.value })} placeholder="e.g. Springfield Elementary" className="w-full px-5 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg font-medium" />
        </div>

        <div>
           <label className="block text-sm font-bold text-slate-700 mb-2">Institution Type</label>
           <select value={data.schoolType} onChange={e => updateData({ ...data, schoolType: e.target.value })} className="w-full px-5 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg">
             <option value="k12">Comprehensive (Preschool to High School)</option>
             <option value="primary">Primary / Elementary School</option>
             <option value="secondary">Secondary / High School</option>
             <option value="university">University / College</option>
           </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
           <div>
             <label className="block text-sm font-bold text-slate-700 mb-2 lowercase first-letter:uppercase">Operating country / jurisdiction</label>
             <div className="relative">
               <Lucide.MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
               <input value={data.country} onChange={e => updateData({ ...data, country: e.target.value })} placeholder="e.g. United Kingdom" className="w-full pl-12 pr-4 py-4 border border-slate-300 rounded-xl bg-white text-slate-800 font-medium focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg" />
             </div>
           </div>
           <div>
             <label className="block text-sm font-bold text-slate-700 mb-2">Timezone</label>
             <div className="relative">
               <Lucide.Clock className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
               <input value={data.timezone} onChange={e => updateData({ ...data, timezone: e.target.value })} placeholder="e.g. Europe/London" className="w-full pl-12 pr-4 py-4 border border-slate-300 rounded-xl bg-white text-slate-800 font-medium focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg" />
             </div>
           </div>
         </div>

        <div>
           <label className="block text-sm font-bold text-slate-700 mb-2">Financial Currency</label>
           {isLocating ? (
              <div className="flex items-center gap-3 px-5 py-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-500 font-medium">
                 <Lucide.Loader2 className="w-5 h-5 animate-spin"/> Detecting local currency-settings...
              </div>
           ) : (
              <select value={data.currency} onChange={e => updateData({ ...data, currency: e.target.value })} className="w-full px-5 py-4 border border-slate-300 rounded-xl bg-white focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow text-lg font-medium">
                {allowedCurrencies.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
           )}
           <p className="text-sm text-slate-500 mt-3 flex items-start gap-2">
              <Lucide.Info className="w-5 h-5 shrink-0 text-indigo-500" /> 
              GPS has automatically set up native geolocation recommendations. You can freely edit and adjust all settings to match your institution.
           </p>
        </div>
      </div>

      <div className="pt-8 flex justify-end">
         <button onClick={handleNext} disabled={!data.name} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition disabled:opacity-50 shadow-lg shadow-indigo-200 text-lg">
            Continue <Lucide.ArrowRight className="w-6 h-6" />
         </button>
      </div>
    </div>
  );
}
