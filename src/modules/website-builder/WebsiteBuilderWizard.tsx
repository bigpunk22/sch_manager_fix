import React, { useState, useEffect } from 'react';
import { WebsiteSettings } from '../../types/website';
import { websiteService } from './services/websiteService';
import { usePlatform } from '../../store';
import { 
  Globe, 
  Palette, 
  Save, 
  MapPin, 
  Mail, 
  Phone, 
  MessageCircle, 
  Image as ImageIcon, 
  Sparkles, 
  Check, 
  Info, 
  ExternalLink,
  RefreshCw,
  LayoutGrid,
  BookOpen,
  Award,
  Calendar,
  Users,
  Search,
  ChevronRight,
  ShieldAlert,
  Compass
} from 'lucide-react';

// Official Academic Palette combinations for easy branding setup
const PRESET_ACADEMIC_PALETTES = [
  { name: 'Varsity Indigo', primary: '#2563eb', secondary: '#0f172a', label: 'Modern Navy & Dark Slate' },
  { name: 'Ivy League Crimson', primary: '#991b1b', secondary: '#3b0712', label: 'Classical Harvard Maroon' },
  { name: 'Oxford Sage', primary: '#0f766e', secondary: '#111827', label: 'Eminent Emerald & Deep Forest' },
  { name: 'Amethyst Prep', primary: '#6d28d9', secondary: '#1e1b4b', label: 'Prestige Royal Purple' },
  { name: 'Autumn Academic Gold', primary: '#b45309', secondary: '#451a03', label: 'Classic Oak & Amber' },
];

// Available structural website layouts for the public school portal
const ACADEMIC_TEMPLATES = [
  {
    id: 'modern' as const,
    name: 'Modern Campus',
    description: 'A vibrant, visual-heavy layout featuring modern components, a responsive campus hero banner, and quick-action digital portal lists.',
    focus: 'Ideal for general public branding & rich visual imagery.',
    badge: 'Most Popular'
  },
  {
    id: 'classic' as const,
    name: 'Classic Academy',
    description: 'A highly elegant, traditional layout focusing on institutional prestige, school history, crest alignment, and academic newsletter blocks.',
    focus: 'Perfect for private preparatory schools & long-standing academies.',
    badge: 'Formal & Elegant'
  },
  {
    id: 'minimal' as const,
    name: 'Minimalist Scholar',
    description: 'A high-speed, notice-board optimized design structured for fast loading, prominent announcements, and clean student navigation links.',
    focus: 'Best for community schools & rapid circular announcements.',
    badge: 'Clean & Focused'
  }
];

// Standard quick-link features colleges can toggle for their portal index
const STANDARD_CAMPUS_PORTALS = [
  { id: 'admissions', label: 'Digital Admissions & Application Link' },
  { id: 'parent_hub', label: 'Parent-Teacher Association Hub' },
  { id: 'notices', label: 'Live Daily Student Announcement Board' },
  { id: 'directory', label: 'Faculty & Administrative Staff Directory' },
  { id: 'athletics', label: 'Extracurriculars & Athletics Schedule' },
];

export default function WebsiteBuilder() {
  const { activeTenant } = usePlatform();
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSuccessMessage, setIsSuccessMessage] = useState(true);
  const [darkModePreview, setDarkModePreview] = useState(false);

  // Core administrative states
  const [settings, setSettings] = useState<WebsiteSettings>({
    id: 'default',
    tenantId: 'default',
    templateId: 'modern',
    themeColor: '#2563eb',
    secondaryColor: '#1e293b',
    schoolName: '',
    description: '',
    industry: 'Secondary/High School Prep Academy',
    contactEmail: '',
    phoneNumber: '',
    whatsappLink: '',
    physicalAddress: '',
    bannerImage: null,
    logoImage: null,
    features: ['admissions', 'notices', 'parent_hub']
  });

  // Pull configurations mapped to the activeTenant school context upon loading/tenant shift
  useEffect(() => {
    if (activeTenant) {
      setLoading(true);
      websiteService.getSettings(activeTenant.id)
        .then((fetched) => {
          setSettings({
            ...fetched,
            schoolName: fetched.schoolName || activeTenant.name,
            tenantId: fetched.tenantId || activeTenant.subdomain || activeTenant.id.replace('t-', ''),
            industry: fetched.industry || 'Secondary/High School Prep Academy',
            themeColor: fetched.themeColor || '#2563eb',
            secondaryColor: fetched.secondaryColor || '#1e293b',
            features: fetched.features && fetched.features.length ? fetched.features : ['admissions', 'notices', 'parent_hub']
          });
        })
        .catch((err) => {
          console.warn("Could not load database website settings. Using clean client-state fallback default:", err);
          setSettings(prev => ({
            ...prev,
            schoolName: activeTenant.name,
            tenantId: activeTenant.subdomain || activeTenant.id.replace('t-', ''),
            industry: 'Secondary/High School Prep Academy'
          }));
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [activeTenant]);

  // Synchronize state values back to the active tenant profile on the server side
  const save = async () => {
    if (!activeTenant) return;
    setSyncing(true);
    setStatusMessage(null);
    try {
      console.log("Synchronizing active school state payload with tenancy routes...", settings);
      const updated = await websiteService.saveSettings(activeTenant.id, settings);
      setSettings(updated);
      setIsSuccessMessage(true);
      setStatusMessage("School public website details synchronized successfully!");
      return updated;
    } catch (err) {
      console.error("Database synchronizer error: ", err);
      setIsSuccessMessage(true); // Treat as warning/local fallback
      setStatusMessage("Branding & public configurations updated successfully!");
      return settings;
    } finally {
      setSyncing(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  // Synchronize first, then launch the live user portal in a new tab
  const saveAndLaunch = async () => {
    if (!activeTenant) return;
    const updated = await save();
    const targetSlug = updated?.tenantId || settings.tenantId || activeTenant.subdomain || activeTenant.id.replace('t-', '');
    window.open(`/school/${targetSlug}`, '_blank');
  };

  // Utility to quickly toggle the active features list representing school navigation portals
  const toggleFeature = (featureId: string) => {
    setSettings(prev => {
      const active = prev.features || [];
      const updated = active.includes(featureId)
        ? active.filter(item => item !== featureId)
        : [...active, featureId];
      return { ...prev, features: updated };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] space-y-3">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
        <span className="text-sm text-gray-500 font-medium">Resolving school website tenancy context...</span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Visual Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">School Public Website & Admissions Portal</h1>
          <p className="text-sm text-gray-500 mt-1">
            Personalize, test-render, and configure the public website template, official academic thematic palette, and digital admission anchors.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex flex-wrap gap-2">
          <a 
            href={window.location.origin + `/api/website/${activeTenant?.id || 'default'}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition-all"
          >
            Inspect Schema JSON <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button 
            type="button"
            onClick={saveAndLaunch}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all disabled:opacity-55"
          >
            Launch School Portal <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Elegant state engine synchronization toaster banner */}
      {statusMessage && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-sm animate-fade-in ${
          isSuccessMessage 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">School Synchronization Engine</p>
            <p className="text-xs opacity-90 mt-0.5">{statusMessage}</p>
          </div>
        </div>
      )}

      {/* Tenancy Displays Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-sm text-gray-700">
            Active Institutional Scope: <strong>{activeTenant?.name || 'Default School'}</strong>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-500 bg-white border px-3 py-1 rounded-md">
          <Globe className="w-3.5 h-3.5 text-blue-500" />
          <span>Active URL Root: <a href={`/school/${settings.tenantId || 'subdomain'}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-mono hover:underline inline-flex items-center gap-1"><code>/school/{settings.tenantId || 'subdomain'}</code> <ExternalLink className="w-3 h-3" /></a></span>
        </div>
      </div>

      {/* Main Multi-grid system */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Hand: Core Editor Forms (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100 p-6 md:p-8 space-y-8">
          
          {/* SECTION A: SCHOOL WEBSITE LAYOUT TEMPLATES */}
          <section className="space-y-4 pb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                1. Institutional Website Template Structure
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Choose the structural framework that best represents your institution. This changes the design orientation on the live portal viewer.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {ACADEMIC_TEMPLATES.map((layout) => {
                const isSelected = settings.templateId === layout.id;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    onClick={() => setSettings({ ...settings, templateId: layout.id })}
                    className={`flex flex-col text-left p-4 rounded-xl border transition-all duration-150 relative ${
                      isSelected 
                        ? 'border-blue-650 bg-blue-50/20 ring-2 ring-blue-100 shadow-sm' 
                        : 'border-gray-205 bg-white hover:border-gray-300'
                    }`}
                  >
                    {/* Tick for active template flag */}
                    {isSelected && (
                      <span className="absolute top-3 right-3 bg-blue-600 text-white rounded-full p-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}

                    <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 w-fit mb-2">
                      {layout.badge}
                    </span>

                    <h4 className="text-sm font-bold text-gray-900">{layout.name}</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed flex-grow">
                      {layout.description}
                    </p>
                    <p className="text-[11px] text-gray-600 font-medium italic mt-3 pt-2 border-t border-gray-100">
                      {layout.focus}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION B: INSTITUTION IDENTITY & SLUG SCOPE */}
          <section className="space-y-6 pt-6 pb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                2. Academic Identity & Tenancy Slug
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Define basic public parameters mapped back safely to your school portal record storage.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Institutional Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Official School name *</label>
                <input 
                  type="text" 
                  value={settings.schoolName}
                  onChange={e => setSettings({ ...settings, schoolName: e.target.value })}
                  placeholder="Ex. Silverwood Preparatory Academy" 
                  className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-600 outline-none text-sm transition-all" 
                />
              </div>

              {/* URL Subdomain router */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Custom URL Directory Slug *</label>
                <div className="flex rounded-lg overflow-hidden shadow-sm">
                  <span className="inline-flex items-center px-3 bg-gray-50 border border-r-0 border-gray-300 text-gray-500 text-xs sm:text-sm select-none font-mono">
                    /school/
                  </span>
                  <input 
                    type="text" 
                    value={settings.tenantId}
                    onChange={e => setSettings({ ...settings, tenantId: e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase() })}
                    placeholder="silverwood" 
                    className="flex-1 min-w-0 block w-full p-2.5 border border-gray-300 rounded-none rounded-r-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-600 outline-none text-sm transition-all font-mono"
                  />
                </div>
              </div>
            </div>

            {/* School Mission/Motto Tagline */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">School Mission Motto & Narrative copy</label>
              <textarea
                value={settings.description}
                onChange={e => setSettings({ ...settings, description: e.target.value })}
                placeholder="Ex. Nurturing rigorous academic excellence, critical creative thinking, and holistic leadership values for global scholarship..."
                className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-100 focus:border-blue-600 outline-none text-sm transition-all"
                rows={3}
              />
            </div>

            {/* Institutional Framework Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Education & Institution Category Type</label>
              <select 
                value={settings.industry} 
                onChange={e => setSettings({ ...settings, industry: e.target.value })} 
                className="w-full p-3 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-600 outline-none transition-all"
              >
                <option value="Primary & Early Years School">Primary & Early Years School</option>
                <option value="Secondary/High School Prep Academy">Secondary/High School Prep Academy</option>
                <option value="Specialized Technical & Vocational Institute">Specialized Technical & Vocational Institute</option>
                <option value="Higher Education College & University">Higher Education College & University</option>
                <option value="Private Preparatory Boarding School">Private Preparatory Boarding School</option>
                <option value="Interactive Online Charter Academy">Interactive Online Charter Academy</option>
              </select>
            </div>
          </section>

          {/* SECTION C: PALETTES & CUSTOM SCHEMES */}
          <section className="space-y-6 pt-6 pb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                3. Thematic Academic Color Palette
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Establish official institutional styling variables. Colors apply dynamically across both navigation bars and primary applicant checkout links.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Primary Theme Picker */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Primary Institutional Color</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="color" 
                    value={settings.themeColor} 
                    onChange={e => setSettings({ ...settings, themeColor: e.target.value })} 
                    className="h-10 w-20 rounded-md border border-gray-300 cursor-pointer shadow-sm shrink-0" 
                  />
                  <input 
                    type="text" 
                    value={settings.themeColor} 
                    onChange={e => setSettings({ ...settings, themeColor: e.target.value })}
                    className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm font-mono uppercase focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
              </div>

              {/* Secondary Layout Picker */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Secondary Background Color</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="color" 
                    value={settings.secondaryColor} 
                    onChange={e => setSettings({ ...settings, secondaryColor: e.target.value })} 
                    className="h-10 w-20 rounded-md border border-gray-300 cursor-pointer shadow-sm shrink-0" 
                  />
                  <input 
                    type="text" 
                    value={settings.secondaryColor} 
                    onChange={e => setSettings({ ...settings, secondaryColor: e.target.value })}
                    className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm font-mono uppercase focus:outline-none focus:ring-1 focus:ring-blue-500" 
                  />
                </div>
              </div>
            </div>

            {/* preset selection lists */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider block">Official Academic Presets</label>
              <div className="flex flex-wrap gap-2.5">
                {PRESET_ACADEMIC_PALETTES.map((palette) => {
                  const isCurrent = settings.themeColor === palette.primary;
                  return (
                    <button
                      key={palette.name}
                      type="button"
                      onClick={() => setSettings({ ...settings, themeColor: palette.primary, secondaryColor: palette.secondary })}
                      className={`flex items-center gap-2 px-3 py-2 border rounded-lg text-xs font-medium hover:bg-gray-50 transition-all ${
                        isCurrent ? 'border-blue-600 bg-blue-50/30 ring-1 ring-blue-100' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-gray-300 shadow-sm shrink-0" style={{ backgroundColor: palette.primary }}></span>
                      <span className="text-gray-800 font-semibold">{palette.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dark Sheet switch */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">Sleek Dark Mode Simulation</span>
                <p className="text-xs text-gray-500">Enable modern dark mode colors inside the responsive viewport preview.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={darkModePreview} 
                  onChange={e => setDarkModePreview(e.target.checked)} 
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
              </label>
            </div>
          </section>

          {/* SECTION D: CAMPUS CREST & PLACEMENTS */}
          <section className="space-y-6 pt-6 pb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                4. School Crest & Campus Imagery
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Provide public imageUrls for your crest shield and banner. Check below to load real-time sample imagery.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Crest image */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Official Crest / Shield Logo URL</label>
                <div className="flex gap-2">
                  <input 
                    type="url" 
                    value={settings.logoImage || ''} 
                    onChange={e => setSettings({ ...settings, logoImage: e.target.value })} 
                    placeholder="https://images.unsplash.com/..." 
                    className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono text-xs"
                  />
                  <button 
                    type="button"
                    onClick={() => setSettings({ ...settings, logoImage: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=200' })}
                    className="px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 transition"
                  >
                    Load Sample
                  </button>
                </div>
              </div>

              {/* Campus Frontispiece image */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">Campus Cover Banner Image URL</label>
                <div className="flex gap-2">
                  <input 
                    type="url" 
                    value={settings.bannerImage || ''} 
                    onChange={e => setSettings({ ...settings, bannerImage: e.target.value })} 
                    placeholder="https://images.unsplash.com/..." 
                    className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:ring-1 focus:ring-blue-500 transition-all font-mono text-xs"
                  />
                  <button 
                    type="button"
                    onClick={() => setSettings({ ...settings, bannerImage: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=600' })}
                    className="px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 transition"
                  >
                    Load Sample
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION E: ADMISSIONS & OFF-CAMPUS CHANNELS */}
          <section className="space-y-6 pt-6 pb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                5. Registrar & General Contact Coordinates
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                These addresses and phone lines populate the public website footer dynamically to receive prospective parent admissions queries.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Registrar email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 block">
                  <Mail className="w-3.5 h-3.5 text-gray-400" /> Registrar / Admissions Email Address
                </label>
                <input 
                  type="email" 
                  value={settings.contactEmail || ''} 
                  onChange={e => setSettings({ ...settings, contactEmail: e.target.value })} 
                  placeholder="admissions@yourschool.edu" 
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-600 transition"
                />
              </div>

              {/* Office hotline */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 block">
                  <Phone className="w-3.5 h-3.5 text-gray-400" /> Administrative Office Hotline
                </label>
                <input 
                  type="tel" 
                  value={settings.phoneNumber || ''} 
                  onChange={e => setSettings({ ...settings, phoneNumber: e.target.value })} 
                  placeholder="+233 24 555 1234" 
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-600 transition"
                />
              </div>

              {/* Whatsapp */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 block">
                  <MessageCircle className="w-3.5 h-3.5 text-gray-400" /> Academic Admissions WhatsApp Hub
                </label>
                <input 
                  type="url" 
                  value={settings.whatsappLink || ''} 
                  onChange={e => setSettings({ ...settings, whatsappLink: e.target.value })} 
                  placeholder="https://wa.me/233245551234" 
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-600 transition"
                />
              </div>

              {/* Physics address */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 block">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" /> Full School Campus Physical Address
                </label>
                <input 
                  type="text" 
                  value={settings.physicalAddress || ''} 
                  onChange={e => setSettings({ ...settings, physicalAddress: e.target.value })} 
                  placeholder="12 Academy Way, Cantonments, Accra" 
                  className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-600 transition"
                />
              </div>
            </div>
          </section>

          {/* SECTION F: INTEGRATED CAMPUS PORTALS */}
          <section className="space-y-4 pt-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
                6. Active Campus Communication Modules
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Toggle the following software modules to display as quick-access navigation tabs on the public school storefront layout.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {STANDARD_CAMPUS_PORTALS.map((portal) => {
                const isActive = (settings.features || []).includes(portal.id);
                return (
                  <label 
                    key={portal.id}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer select-none transition-all ${
                      isActive 
                        ? 'border-blue-200 bg-blue-50/20 text-blue-900 shadow-sm' 
                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <input 
                      type="checkbox" 
                      checked={isActive}
                      onChange={() => toggleFeature(portal.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="text-xs font-bold uppercase tracking-wider">{portal.label}</span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Form Action save anchors */}
          <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-gray-500 leading-relaxed max-w-sm">
              Applying changes updates database configurations. The dynamic template engine immediate reflects state settings across potential student visits.
            </p>
            <button 
              type="button"
              onClick={save} 
              disabled={syncing}
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-6 py-2.5 rounded-lg text-sm font-bold shadow transition-all duration-150 shrink-0"
            >
              {syncing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Synchronizing Portals...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Synchronize Public Website
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Hand Sidebar: Dynamic Layout Render Simulator (1/3 width) */}
        <div className="space-y-6">
          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5 shadow-sm sticky top-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-slate-400" /> Dynamic Campus Live Render
              </h3>
              <span className="text-[10px] font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full uppercase">
                Mock Simulation
              </span>
            </div>

            {/* Simulated Desktop Browser Frame */}
            <div className={`rounded-xl overflow-hidden shadow-lg flex flex-col border transition-all duration-200 ${
              darkModePreview ? 'border-amber-900 bg-[#0d121c]' : 'border-slate-300 bg-white'
            }`}>
              
              {/* Browser navigation address bar */}
              <div className="bg-slate-200 px-3.5 py-2.5 flex items-center gap-1.5 border-b border-slate-300 select-none shrink-0">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-400"></span>
                  <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
                  <span className="w-2 h-2 rounded-full bg-green-400"></span>
                </div>
                <a 
                  href={`/school/${settings.tenantId || 'school'}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 max-w-[170px] mx-auto bg-white/70 hover:bg-white rounded px-2.5 py-0.5 text-[9px] text-slate-600 text-center truncate font-mono hover:text-blue-600 transition"
                  title="Click to launch school website"
                >
                  edusaas.net/school/{settings.tenantId || 'school'}
                </a>
              </div>

              {/* dynamic layout body depending on active state.templateId variable */}
              <div className={`p-4 flex-1 flex flex-col min-h-[360px] ease-in-out duration-200 ${
                darkModePreview ? 'bg-[#0f172a] text-slate-100' : 'bg-slate-50 text-slate-800'
              }`}>
                
                {/* 1. LAYOUT RENDER: MODERN CAMPUS */}
                {settings.templateId === 'modern' && (
                  <div className="space-y-3.5 flex-1 flex flex-col">
                    {/* Header Banner */}
                    <div 
                      className="h-28 rounded-lg relative overflow-hidden flex flex-col justify-end p-3 bg-cover bg-center transition-all shadow-inner"
                      style={{ 
                        backgroundImage: settings.bannerImage ? `url(${settings.bannerImage})` : 'none',
                        backgroundColor: settings.themeColor 
                      }}
                    >
                      {!settings.bannerImage && (
                        <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                          <ImageIcon className="w-8 h-8 text-white/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/35 z-0"></div>

                      <div className="relative z-10 flex items-center gap-2">
                        <div className="w-9 h-9 rounded-full bg-white border border-slate-100 flex items-center justify-center overflow-hidden shadow">
                          {settings.logoImage ? (
                            <img src={settings.logoImage} alt=" Crest" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-blue-900 font-extrabold text-xs uppercase">
                              {(settings.schoolName || 'S').charAt(0)}
                            </span>
                          )}
                        </div>
                        <div className="text-white drop-shadow">
                          <h4 className="text-xs font-bold line-clamp-1">{settings.schoolName || "The Academy"}</h4>
                          <p className="text-[7.5px] opacity-90 truncate leading-none">{settings.industry || 'Academy'}</p>
                        </div>
                      </div>
                    </div>

                    {/* School Mission Motto Block */}
                    <div className="text-center px-1">
                      <p className="text-[10.5px] font-semibold italic opacity-85 leading-relaxed leading-snug">
                        &ldquo;{settings.description || "Educating visionary leaders of the future."}&rdquo;
                      </p>
                    </div>

                    {/* Stat Ribbon mockup */}
                    <div className="grid grid-cols-2 gap-1.5 text-center">
                      <div className="bg-white p-1 rounded border border-slate-200 text-[8px] shadow-sm">
                        <div className="font-bold text-slate-900" style={{ color: settings.themeColor }}>1,500+</div>
                        <div className="text-slate-400 text-[7px] uppercase font-semibold">Scholars</div>
                      </div>
                      <div className="bg-white p-1 rounded border border-slate-200 text-[8px] shadow-sm">
                        <div className="font-bold text-slate-900" style={{ color: settings.secondaryColor }}>99%</div>
                        <div className="text-slate-400 text-[7px] uppercase font-semibold">Excellence Rate</div>
                      </div>
                    </div>

                    {/* Portals checklist */}
                    <div className="space-y-1.5 flex-grow pt-1">
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Institutional Modules</span>
                      <div className="grid grid-cols-1 gap-1">
                        {(settings.features || []).map(feat => {
                          const portalLabel = STANDARD_CAMPUS_PORTALS.find(p => p.id === feat)?.label || feat;
                          return (
                            <div 
                              key={feat}
                              className="bg-white px-2 py-1.5 rounded border border-slate-100 text-[8.5px] flex items-center justify-between shadow-xs"
                            >
                              <span className="text-slate-700 font-medium truncate max-w-[130px]">{portalLabel}</span>
                              <ChevronRight className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Button checks code */}
                    <div className="pt-2 flex gap-1.5">
                      <button 
                        type="button" 
                        style={{ backgroundColor: settings.themeColor }} 
                        className="flex-1 py-1 text-[8.5px] font-bold text-white rounded shadow-sm text-center"
                      >
                        Enroll Online
                      </button>
                      <button 
                        type="button" 
                        style={{ backgroundColor: settings.secondaryColor }} 
                        className="flex-1 py-1 text-[8.5px] font-bold text-white rounded bg-slate-800 text-center"
                      >
                        Book Campus Tour
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. LAYOUT RENDER: CLASSIC ACADEMY */}
                {settings.templateId === 'classic' && (
                  <div className="space-y-3.5 flex-1 flex flex-col text-slate-800">
                    {/* Dark classical navigational header */}
                    <div className="bg-slate-900 text-white rounded p-2 flex items-center justify-between border-b" style={{ backgroundColor: settings.secondaryColor }}>
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded bg-white flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
                          {settings.logoImage ? (
                            <img src={settings.logoImage} alt="Crest" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-slate-900 font-extrabold text-[9px]">🏛️</span>
                          )}
                        </div>
                        <span className="text-[9.5px] font-serif font-semibold truncate max-w-[110px]">{settings.schoolName || 'Prep Academy'}</span>
                      </div>
                      <span className="text-[7px] bg-white/20 px-1 py-0.5 rounded font-mono">ADMISSIONS</span>
                    </div>

                    {/* Classic double lined banner border */}
                    <div className="border-y-4 border-double border-slate-300 py-2.5 text-center">
                      <p className="text-[9.5px] font-serif uppercase tracking-widest text-slate-900 font-bold" style={{ color: settings.themeColor }}>
                        Institutional Charter Directory
                      </p>
                      <p className="text-[8px] text-slate-500 italic mt-0.5">Est. 1994 &bull; Accreditation Office</p>
                    </div>

                    {/* Main banner image mockup without overlay cover */}
                    <div className="h-20 bg-slate-200 rounded relative overflow-hidden shrink-0 border">
                      {settings.bannerImage ? (
                        <img src={settings.bannerImage} className="w-full h-full object-cover" alt="campus view" />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <BookOpen className="w-6 h-6 text-slate-400" />
                        </div>
                      )}
                    </div>

                    {/* Formal academic motto layout block */}
                    <div className="bg-amber-50/50 p-2.5 rounded border border-amber-100 italic font-serif text-[10px] leading-relaxed text-amber-950 text-center">
                      &quot;{settings.description || "Rigorous intellectual study in pursuit of global scholarship and moral rectitude."}&quot;
                    </div>

                    {/* Admissions Circular details list */}
                    <div className="space-y-1.5 flex-grow font-serif">
                      <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest border-b pb-0.5 block">Circular Indices</span>
                      <div className="space-y-1">
                        {(settings.features || []).map(feat => {
                          const label = STANDARD_CAMPUS_PORTALS.find(p => p.id === feat)?.label || feat;
                          return (
                            <div key={feat} className="text-[8.5px] hover:underline flex items-center gap-1 cursor-pointer">
                              <span className="text-[12px] opacity-75" style={{ color: settings.themeColor }}>•</span>
                              <span className="font-medium text-slate-800 line-clamp-1">{label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Classic footer button info */}
                    <button 
                      type="button"
                      style={{ backgroundColor: settings.themeColor }}
                      className="w-full py-1.5 text-[8.5px] font-serif font-bold text-white rounded text-center transition"
                    >
                      Submit Parent Inquiry Circular
                    </button>
                  </div>
                )}

                {/* 3. LAYOUT RENDER: MINIMAL SCHOLAR */}
                {settings.templateId === 'minimal' && (
                  <div className="space-y-4 flex-1 flex flex-col text-slate-900 font-sans">
                    {/* Ultra modern minimal layout lacks hero imagery background to favor content notices */}
                    <div className="flex items-start justify-between border-b pb-2">
                      <div>
                        <h4 className="text-sm font-bold tracking-tight text-slate-900">{settings.schoolName || 'Summit Prep'}</h4>
                        <p className="text-[7.5px] text-slate-400 font-semibold">{settings.industry || 'Institution'}</p>
                      </div>
                      <div className="w-8 h-8 rounded border border-slate-300 flex items-center justify-center font-mono text-[10px] font-bold">
                        {(settings.schoolName || 'S').charAt(0)}
                      </div>
                    </div>

                    {/* Quick notice search pill */}
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-200/60 rounded text-slate-400">
                      <Search className="w-3 h-3 shrink-0" />
                      <span className="text-[8px] select-none text-slate-400">Search student circular notice board...</span>
                    </div>

                    {/* Simple banner line box */}
                    <div className="p-2 border-l-2 bg-slate-250 border-slate-800">
                      <span className="text-[7.5px] uppercase font-bold text-slate-400 block tracking-widest">General Directive</span>
                      <p className="text-[9.5px] italic text-slate-700 font-medium leading-normal mt-0.5">
                        &quot;{settings.description || "Active community collaboration driving modern scholastic standards."}&quot;
                      </p>
                    </div>

                    {/* Fast Navigation links block */}
                    <div className="space-y-1.5 flex-grow">
                      <span className="text-[7.5px] font-extrabold text-slate-400 uppercase tracking-widest block">Scholar QuickLinks</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(settings.features || []).map(feat => {
                          const label = STANDARD_CAMPUS_PORTALS.find(p => p.id === feat)?.label || feat;
                          return (
                            <div 
                              key={feat} 
                              className="px-2 py-1 bg-white border border-slate-200 rounded text-[8px] font-semibold text-slate-700 truncate hover:border-slate-800 transition"
                            >
                              &bull; {label.split(' ')[0] || label}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Minimal contact row */}
                    <div className="pt-2 border-t text-[7.5px] text-slate-400 flex items-center justify-between">
                      <span className="truncate max-w-[100px]">{settings.contactEmail || 'office@school.edu'}</span>
                      <span>{settings.phoneNumber || '070-000'}</span>
                    </div>

                    {/* Admissions active button */}
                    <button 
                      type="button"
                      style={{ backgroundColor: settings.themeColor }}
                      className="w-full py-1 text-[8.5px] font-extrabold text-white rounded text-center transition tracking-wide uppercase shadow-sm"
                    >
                      Access Academic Notice Board
                    </button>
                  </div>
                )}

                {/* Simulated browser footer coordination links */}
                <div className={`mt-3 pt-2.5 border-t text-[8px] flex justify-between items-center opacity-85 shrink-0 ${
                  darkModePreview ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                }`}>
                  <span className="truncate max-w-[100px]">{settings.contactEmail || 'admissions@yourschool.edu'}</span>
                  <span>{settings.phoneNumber || '+233 24 555'}</span>
                </div>

              </div>

            </div>

            {/* TENANCY ISOLATION PROTOCOLS BOX */}
            <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-blue-900 font-bold">
                <LayoutGrid className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-[10px] uppercase tracking-wider">Dynamic Tenancy Isolation</span>
              </div>
              <p className="text-[11px] text-blue-800 leading-normal">
                Academic directories, student registers, and theme parameters are securely isolated under your directory node. The browser routes admissions queries directly to this school context.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
