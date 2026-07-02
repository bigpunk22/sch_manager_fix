import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { WebsiteSettings } from '../../types/website';
import { websiteService } from './services/websiteService';
import { 
  BookOpen, 
  MapPin, 
  Mail, 
  Phone, 
  MessageCircle, 
  ArrowRight, 
  Calendar, 
  Users, 
  Award, 
  Heart, 
  ShieldCheck, 
  FileText, 
  Send,
  Sparkles,
  ChevronRight,
  Info,
  CheckCircle2,
  Lock,
  ArrowLeft
} from 'lucide-react';

const STATIC_FACULTY = [
  { name: 'Dr. Sarah Greenfield', role: 'Principal / Head of School', dept: 'Administration', image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200' },
  { name: 'Prof. Marcus Vance', role: 'Dean of Academic Development', dept: 'Faculty Support', image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200' },
  { name: 'Mrs. Evelyn Diaz', role: 'Head of Admissions & Student Care', dept: 'Registrar', image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200' },
];

const STATIC_ANNOUNCEMENTS = [
  { date: 'June 18, 2026', title: 'Admissions Open for Winter Term Academic Year 2026/2027', category: 'General' },
  { date: 'June 14, 2026', title: 'PTA General Assembly & Curricular Modernization Forum scheduled', category: 'PTA' },
  { date: 'May 30, 2026', title: 'Outstanding SAT Scores & Academic Honors Recognition Reports published', category: 'Academics' },
];

export default function SchoolPublicPortal() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);

  // Admissions Application Interactive Form state
  const [studentName, setStudentName] = useState('');
  const [studentGrade, setStudentGrade] = useState('Grade 10');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [appSubmitted, setAppSubmitted] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);

  useEffect(() => {
    if (tenantId) {
      setLoading(true);
      websiteService.getSettings(tenantId)
        .then((fetched) => {
          setSettings(fetched);
          setError(null);
        })
        .catch((err) => {
          console.error("Failed fetching settings for", tenantId, err);
          setError("Could not retrieve website context. Ensuring default fallback states.");
          // Create fallback settings so user is never locked out of view
          setSettings({
            id: 'default',
            tenantId: tenantId,
            templateId: 'modern',
            themeColor: '#2563eb',
            secondaryColor: '#1e293b',
            schoolName: tenantId.charAt(0).toUpperCase() + tenantId.slice(1) + ' Academy',
            description: 'A prestigious learning institution dedicated to high scholastic benchmarks, community values, and creative technological advancement.',
            industry: 'Secondary/High School Prep Academy',
            contactEmail: `registrar@${tenantId}.edu`,
            phoneNumber: '+233 24 555 9090',
            whatsappLink: 'https://wa.me/233245559090',
            physicalAddress: 'University Avenue, Accra, Ghana',
            bannerImage: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=1200',
            logoImage: null,
            features: ['admissions', 'notices', 'parent_hub', 'directory', 'athletics']
          });
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [tenantId]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingApp(true);
    setTimeout(() => {
      setSubmittingApp(false);
      setAppSubmitted(true);
    }, 1500);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-screen bg-slate-50 space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
        <p className="text-sm font-medium text-slate-500">Retrieving official school registries...</p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-screen bg-slate-50 space-y-3">
        <p className="text-slate-700 font-semibold text-lg">Subdomain Registry Unresolved</p>
        <p className="text-sm text-slate-500 max-w-sm text-center">We couldn't connect this subdomain mapping to any active school tenant profile.</p>
        <Link to="/website-builder" className="text-sm text-blue-600 hover:underline">Return to Builder</Link>
      </div>
    );
  }

  const primaryColor = settings.themeColor || '#2563eb';
  const secondaryColor = settings.secondaryColor || '#1e293b';
  const activeFeatures = settings.features || [];

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50 text-slate-900 selection:bg-blue-100">
      
      {/* SaaS Sandbox Banner Overlay */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 text-white text-xs py-2 px-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
          <span>
            You are viewing the live published website for <strong>{settings.schoolName}</strong>. 
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link 
            to="/website-builder" 
            className="bg-white/10 hover:bg-white/20 text-white font-bold py-1 px-3 rounded text-[10px] uppercase transition flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3 h-3" /> Back to Dashboard Editor
          </Link>
        </div>
      </div>

      {/* --- TEMPLATE LAYOUT 1: MODERN CAMPUS --- */}
      {settings.templateId === 'modern' && (
        <div className="flex-1 flex flex-col">
          {/* Main Hero Header Navigation */}
          <nav className="bg-white border-b sticky top-0 z-50 shadow-xs">
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border shadow-sm shrink-0">
                  {settings.logoImage ? (
                    <img src={settings.logoImage} alt="School Crest" className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen className="w-5 h-5" style={{ color: primaryColor }} />
                  )}
                </div>
                <div>
                  <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-tight">
                    {settings.schoolName}
                  </h1>
                  <span className="text-[10px] text-slate-500 font-medium tracking-wide uppercase leading-none">
                    {settings.industry}
                  </span>
                </div>
              </div>

              {/* public tabs */}
              <div className="hidden md:flex items-center gap-6">
                <a href="#about" className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition">About Us</a>
                {activeFeatures.includes('notices') && <a href="#notices" className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition">Notice Board</a>}
                {activeFeatures.includes('directory') && <a href="#faculty" className="text-sm font-semibold text-slate-700 hover:text-slate-900 transition">Our Faculty</a>}
                {activeFeatures.includes('admissions') && (
                  <a 
                    href="#apply" 
                    style={{ backgroundColor: primaryColor }} 
                    className="text-xs font-bold text-white py-2 px-4 rounded-md shadow-sm hover:opacity-90 transition uppercase tracking-wider"
                  >
                    Admissions Open
                  </a>
                )}
              </div>
            </div>
          </nav>

          {/* Hero Banner Area */}
          <div className="relative text-white py-24 md:py-32 bg-slate-950 overflow-hidden">
            <div className="absolute inset-0 opacity-40 z-0">
              {settings.bannerImage ? (
                <img src={settings.bannerImage} alt="Campus banner" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full" style={{ backgroundColor: primaryColor }}></div>
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-transparent z-10"></div>

            <div className="max-w-7xl mx-auto px-6 relative z-20 space-y-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-full border border-white/20">
                <Award className="w-3.5 h-3.5 text-amber-400" /> Fully Accredited Prep Institution
              </span>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight max-w-2xl leading-none">
                Nurturing Visionary Leaders Since 1994
              </h2>
              <p className="text-slate-300 text-base md:text-lg max-w-xl leading-relaxed">
                {settings.description || "Educating visionary leaders of the future through balanced creative curricular designs, rigorous standards, and supportive character modeling."}
              </p>
              {activeFeatures.includes('admissions') && (
                <div className="flex gap-4 pt-2">
                  <a 
                    href="#apply" 
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold text-white shadow transition-all hover:translate-x-0.5" 
                    style={{ backgroundColor: primaryColor }}
                  >
                    Begin Admissions Application <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Quick Metrics Cards Strip */}
          <div className="max-w-7xl mx-auto px-6 -mt-8 relative z-30 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex items-start gap-4">
              <div className="p-3 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-2xl font-black text-slate-900">1,500+</h4>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Active Scholars</p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex items-start gap-4">
              <div className="p-3 rounded-lg bg-amber-50 text-amber-600 shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-2xl font-black text-slate-900">100%</h4>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">SAT & University Transition</p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex items-start gap-4">
              <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-2xl font-black text-slate-900">35+</h4>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Academic Club Chapters</p>
              </div>
            </div>
          </div>

          {/* About Us section */}
          <section id="about" className="max-w-7xl mx-auto px-6 py-16 space-y-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider" style={{ color: primaryColor }}>About Our School</span>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Pioneering the Next Generation of Global Innovators
              </h3>
              <p className="text-slate-600 text-sm md:text-base leading-relaxed mt-3">
                {settings.description || "Nurturing rigorous academic excellence, creative leadership, and collaborative standards across diverse Student cohorts."}
              </p>
            </div>
          </section>

          {/* Notices Section */}
          {activeFeatures.includes('notices') && (
            <section id="notices" className="bg-white border-y py-16">
              <div className="max-w-7xl mx-auto px-6 space-y-8">
                <div>
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider" style={{ color: primaryColor }}>Live Broadcast Hub</span>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">Official Student & Parent Notice Board</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {STATIC_ANNOUNCEMENTS.map((ann, i) => (
                    <div key={i} className="p-6 rounded-xl border border-slate-200 hover:border-slate-350 transition-all shadow-xs bg-slate-50/50 space-y-4">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-500">{ann.date}</span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[9px] uppercase tracking-wider">{ann.category}</span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm leading-snug">{ann.title}</h4>
                      <button type="button" className="text-xs font-bold flex items-center gap-1 hover:underline" style={{ color: primaryColor }}>
                        Read full Circular Notice <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Directory section */}
          {activeFeatures.includes('directory') && (
            <section id="faculty" className="max-w-7xl mx-auto px-6 py-16 space-y-8">
              <div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider" style={{ color: primaryColor }}>Administration Board</span>
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">Eminent Faculty and Support Staff</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {STATIC_FACULTY.map((fac, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex items-center gap-4 p-4">
                    <img src={fac.image} alt={fac.name} className="w-16 h-16 rounded-full object-cover shrink-0 border" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm leading-tight">{fac.name}</h4>
                      <p className="text-xs text-slate-500 leading-tight mt-0.5">{fac.role}</p>
                      <span className="inline-block mt-2 text-[9px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full uppercase">
                        {fac.dept}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ADMISSIONS FORM */}
          {activeFeatures.includes('admissions') && (
            <section id="apply" className="bg-slate-900 text-white py-16 border-t border-slate-800" style={{ backgroundColor: secondaryColor }}>
              <div className="max-w-3xl mx-auto px-6 space-y-8">
                <div className="text-center space-y-2">
                  <span className="text-xs font-bold bg-white/10 text-white border border-white/20 px-3 py-1 rounded-full uppercase tracking-wider select-none">
                    Digital Admissions Intake Node
                  </span>
                  <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight">Institutional Student Registry Application</h3>
                  <p className="text-slate-450 text-xs md:text-sm text-slate-300">
                    Parents or guardians: Please populate official student parameters below to map dynamic applications to the Registrar.
                  </p>
                </div>

                {appSubmitted ? (
                  <div className="bg-emerald-50 text-emerald-900 p-8 rounded-2xl border border-emerald-200 text-center space-y-4">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-lg">Application Submitted Successfully!</h4>
                      <p className="text-xs text-emerald-700">The registrar will reach out to <strong>{parentEmail}</strong> shortly inside 2 business days.</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setAppSubmitted(false)}
                      className="text-xs font-bold text-emerald-800 hover:underline"
                    >
                      Apply for another student
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="bg-white text-slate-900 p-6 md:p-8 rounded-2xl shadow-xl space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Stud name */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Prospective Student Name *</label>
                        <input 
                          type="text" 
                          required
                          value={studentName}
                          onChange={e => setStudentName(e.target.value)}
                          placeholder="Elizabeth Diaz"
                          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50 focus:ring-2 focus:ring-blue-105"
                        />
                      </div>
                      {/* Grade query */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Expected Grade Intake *</label>
                        <select 
                          value={studentGrade}
                          onChange={e => setStudentGrade(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50 focus:ring-2"
                        >
                          <option value="Grade 9">Grade 9 (Freshman)</option>
                          <option value="Grade 10">Grade 10 (Sophomore)</option>
                          <option value="Grade 11">Grade 11 (Junior)</option>
                          <option value="Grade 12">Grade 12 (Senior)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Parent name */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Parent/Guardian Name *</label>
                        <input 
                          type="text" 
                          required
                          value={parentName}
                          onChange={e => setParentName(e.target.value)}
                          placeholder="Evelyn Diaz"
                          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
                        />
                      </div>
                      {/* Parent email */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Guardian Contact Email *</label>
                        <input 
                          type="email" 
                          required
                          value={parentEmail}
                          onChange={e => setParentEmail(e.target.value)}
                          placeholder="evelyn@example.com"
                          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
                        />
                      </div>
                      {/* Parent phone */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Guardian Phone Line *</label>
                        <input 
                          type="tel" 
                          required
                          value={parentPhone}
                          onChange={e => setParentPhone(e.target.value)}
                          placeholder="+233 24 555 1212"
                          className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
                        />
                      </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-700 tracking-wider">Academic history notes & specifics</label>
                      <textarea 
                        rows={2}
                        value={additionalNotes}
                        onChange={e => setAdditionalNotes(e.target.value)}
                        placeholder="Please key outstanding curricular performance metrics, honors lists, or athletic placements..."
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={submittingApp}
                      style={{ backgroundColor: primaryColor }}
                      className="w-full py-3 rounded-lg text-white font-bold text-xs uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
                    >
                      {submittingApp ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/80"></div>
                          Storing File Records...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Submit Admissions File
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </section>
          )}

          {/* Footer view */}
          <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-3">
                <h4 className="font-extrabold text-white text-base">{settings.schoolName}</h4>
                <p className="text-xs max-w-sm line-clamp-3">
                  {settings.description || "Rigorous academic study guiding student horizons."}
                </p>
              </div>

              <div className="space-y-3">
                <h5 className="font-bold text-white text-xs uppercase tracking-wider">Campus Details</h5>
                <p className="text-xs flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                  {settings.physicalAddress || 'Registrar office, Accra, Ghana'}
                </p>
                <p className="text-xs flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                  {settings.phoneNumber || '+233 44 444'}
                </p>
              </div>

              <div className="space-y-3">
                <h5 className="font-bold text-white text-xs uppercase tracking-wider">Legal Framework</h5>
                <p className="text-[11px] text-slate-500">
                  Powered securely by EduSaaS Tenancy Engine. Integrated SSL protection active. All rights reserved.
                </p>
              </div>
            </div>
          </footer>
        </div>
      )}


      {/* --- TEMPLATE LAYOUT 2: CLASSIC ACADEMY --- */}
      {settings.templateId === 'classic' && (
        <div className="flex-1 flex flex-col font-serif bg-[#fdfcfa] text-slate-900">
          {/* Elegant Double Line Header */}
          <header className="border-b border-double border-stone-300 py-6 bg-white shrink-0 shadow-xs">
            <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center md:text-left flex items-center gap-3">
                <div className="w-12 h-12 rounded bg-stone-50 border border-stone-300 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                  {settings.logoImage ? (
                    <img src={settings.logoImage} alt="Crest" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold font-serif" style={{ color: primaryColor }}>🏛️</span>
                  )}
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-black text-stone-900 tracking-tight font-serif">
                    {settings.schoolName}
                  </h1>
                  <p className="text-[10px] font-sans text-stone-500 uppercase tracking-widest font-bold">
                    {settings.industry} &bull; ESTD. 1894
                  </p>
                </div>
              </div>

              {/* Standard tabs */}
              <div className="flex gap-6 text-xs font-sans font-bold uppercase tracking-wider text-stone-700">
                <a href="#classic-about" className="hover:text-stone-900">The Charter</a>
                {activeFeatures.includes('notices') && <a href="#classic-notices" className="hover:text-stone-900">Circular Bulletins</a>}
                {activeFeatures.includes('admissions') && (
                  <a href="#classic-apply" className="transition hover:underline" style={{ color: primaryColor }}>
                    Intake Circulars
                  </a>
                )}
              </div>
            </div>
          </header>

          {/* Prestige Motto box with single centered crest */}
          <section className="bg-stone-50 py-12 border-b border-stone-200">
            <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
              <BookOpen className="w-10 h-10 mx-auto text-stone-400" />
              <h2 className="text-2xl md:text-4xl font-extrabold italic font-serif text-stone-950 leading-relaxed text-center px-4 max-w-3xl mx-auto">
                &ldquo;{settings.description || "Educating visionary leaders of the future in preparation for elite global academic achievements."}&rdquo;
              </h2>
              <div className="h-0.5 w-24 bg-stone-300 mx-auto"></div>
              <p className="text-stone-500 font-sans text-xs uppercase tracking-widest font-semibold">
                An Institution of Rigorous Intellectual Merit & Holistic Discipline
              </p>
            </div>
          </section>

          {/* Campus Picture Block */}
          <div className="max-w-5xl mx-auto px-6 py-12 shrink-0">
            <div className="h-96 rounded bg-stone-100 border border-stone-200 overflow-hidden relative shadow-md">
              {settings.bannerImage ? (
                <img src={settings.bannerImage} className="w-full h-full object-cover" alt="campus charter" />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-12 bg-stone-150">
                  <span className="text-stone-400 italic text-sm">Campus Frontispiece Image</span>
                </div>
              )}
            </div>
          </div>

          {/* Notices Circular list */}
          {activeFeatures.includes('notices') && (
            <section id="classic-notices" className="max-w-4xl mx-auto px-6 py-12 border-t border-stone-200 space-y-8">
              <div className="text-center">
                <h3 className="text-xl font-bold font-serif text-stone-950 uppercase tracking-widest">Registrar Notice Bulletins</h3>
                <p className="text-xs text-stone-500 italic mt-1 ml-1.5">Official administrative releases from the Academic Board</p>
              </div>

              <div className="divide-y divide-stone-200">
                {STATIC_ANNOUNCEMENTS.map((ann, i) => (
                  <div key={i} className="py-6 flex flex-col md:flex-row md:items-baseline justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-xs text-stone-400 font-sans font-bold tracking-wider mr-2 uppercase">{ann.date}</span>
                      <h4 className="font-bold font-serif text-stone-900 text-sm md:text-base">{ann.title}</h4>
                    </div>
                    <span className="text-xs hover:underline cursor-pointer text-stone-600 font-sans font-bold flex items-center shrink-0">
                      Examine Circular
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Classic Faculty */}
          {activeFeatures.includes('directory') && (
            <section className="bg-stone-50 py-12 border-y border-stone-200">
              <div className="max-w-4xl mx-auto px-6 space-y-8">
                <div className="text-center">
                  <h3 className="text-xl font-bold font-serif uppercase tracking-widest">Academic Directory</h3>
                  <p className="text-xs text-stone-500 italic mt-1">Eminent educators and scholars holding our curriculum values</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {STATIC_FACULTY.map((fac, i) => (
                    <div key={i} className="bg-white p-6 border rounded shadow-xs text-center space-y-3">
                      <img src={fac.image} alt={fac.name} className="w-20 h-20 rounded-full mx-auto object-cover border" />
                      <div>
                        <h4 className="font-bold text-stone-900 text-sm font-serif">{fac.name}</h4>
                        <p className="text-xs text-stone-500 leading-tight">{fac.role}</p>
                        <p className="text-[10px] text-stone-400 font-sans uppercase font-bold tracking-wider mt-1">{fac.dept}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Classic Form admissions */}
          {activeFeatures.includes('admissions') && (
            <section id="classic-apply" className="max-w-3xl mx-auto px-6 py-16 space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-xl font-black uppercase tracking-widest text-stone-900 font-serif">Apply for Student Intake</h3>
                <p className="text-xs text-stone-500 max-w-lg mx-auto">
                  Submit official parameters below to initiate an active dossier review by our Board of Admissions. All placements are evaluated on ethical character, academic record merit, and aptitude.
                </p>
              </div>

              {appSubmitted ? (
                <div className="p-8 border border-stone-350 rounded bg-[#fdfdfd] text-center space-y-4">
                  <div className="w-12 h-12 rounded-full border border-stone-400 flex items-center justify-center mx-auto text-stone-800">
                    <CheckCircle2 className="w-6 h-6 text-stone-700" />
                  </div>
                  <h4 className="font-bold font-serif text-lg text-stone-900">Application File Registered</h4>
                  <p className="text-xs text-stone-600 max-w-sm mx-auto leading-relaxed">
                    We have securely mapped your candidate parameters to the admissions registry. The office of the Dean will dispatch a circular to <strong>{parentEmail}</strong>.
                  </p>
                  <button type="button" onClick={() => setAppSubmitted(false)} className="text-xs font-bold text-stone-800 underline font-sans">
                    Submit another application
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApply} className="bg-white border p-6 md:p-8 rounded space-y-6 shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-stone-700 block">Candidate Full Name *</label>
                      <input 
                        type="text" 
                        required
                        value={studentName}
                        onChange={e => setStudentName(e.target.value)}
                        placeholder="Johnathon Greenfield"
                        className="w-full p-2.5 border border-stone-300 rounded text-sm bg-stone-50/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-stone-700 block">Prospect Admission Grade *</label>
                      <select 
                        value={studentGrade}
                        onChange={e => setStudentGrade(e.target.value)}
                        className="w-full p-2.5 border border-stone-300 rounded text-sm bg-stone-50/50"
                      >
                        <option value="Grade 9">Grade 9 Enrollment</option>
                        <option value="Grade 10">Grade 10 Enrollment</option>
                        <option value="Grade 11">Grade 11 Enrollment</option>
                        <option value="Grade 12">Grade 12 Enrollment</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-stone-700 block">Parent / Sponsor Name *</label>
                      <input 
                        type="text" 
                        required
                        value={parentName}
                        onChange={e => setParentName(e.target.value)}
                        placeholder="Senator Greenfield"
                        className="w-full p-2.5 border border-stone-300 rounded text-sm bg-stone-50/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-stone-700 block">Guardian Dispatch Email *</label>
                      <input 
                        type="email" 
                        required
                        value={parentEmail}
                        onChange={e => setParentEmail(e.target.value)}
                        placeholder="senator@greenfield.com"
                        className="w-full p-2.5 border border-stone-300 rounded text-sm bg-stone-50/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-stone-700 block">Contact Phone Line *</label>
                      <input 
                        type="tel" 
                        required
                        value={parentPhone}
                        onChange={e => setParentPhone(e.target.value)}
                        className="w-full p-2.5 border border-stone-300 rounded text-sm bg-stone-50/50"
                        placeholder="+233 20 000 0000"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={submittingApp}
                    style={{ backgroundColor: primaryColor }}
                    className="w-full py-3 text-white text-xs font-bold font-sans uppercase tracking-widest hover:opacity-90 transition disabled:opacity-50"
                  >
                    {submittingApp ? 'Drafting Registrar Records...' : 'Deliver Official Candidate Record'}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Footer */}
          <footer className="bg-[#1a1512] text-stone-400 py-12 border-t border-stone-800 text-xs font-sans">
            <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-8 justify-between">
              <div className="space-y-2">
                <h4 className="text-white font-serif font-bold text-sm">{settings.schoolName}</h4>
                <p className="leading-relaxed max-w-sm text-stone-500">
                  An academic preparatory board operating with traditional standards of rigour and character excellence.
                </p>
              </div>
              <div className="space-y-2">
                <h5 className="text-white font-serif font-bold text-[11px] uppercase tracking-wider">Campus Logistics</h5>
                <p>{settings.physicalAddress || 'Accra, Ghana'}</p>
                <p>Register Helpline: {settings.phoneNumber || '+233 24 555'}</p>
              </div>
            </div>
          </footer>
        </div>
      )}


      {/* --- TEMPLATE LAYOUT 3: MINIMAL SCHOLAR --- */}
      {settings.templateId === 'minimal' && (
        <div className="flex-1 flex flex-col font-mono text-slate-900 bg-white">
          <header className="border-b py-6 sticky top-0 bg-white/95 backdrop-blur z-50">
            <div className="max-w-4xl mx-auto px-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded border-2 border-dashed border-slate-400 flex items-center justify-center font-bold text-slate-800">
                  {(settings.schoolName || 'S').charAt(0).toUpperCase()}
                </div>
                <h1 className="text-sm font-bold tracking-tight">{settings.schoolName}</h1>
              </div>

              <div className="flex gap-4 text-[11px] font-bold">
                <a href="#about" className="hover:underline">About</a>
                {activeFeatures.includes('notices') && <a href="#announcements" className="hover:underline">Notices</a>}
                {activeFeatures.includes('admissions') && <a href="#apply" className="hover:underline text-blue-600">Apply</a>}
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-4xl mx-auto px-6 py-12 space-y-12">
            {/* About descriptive strip */}
            <section id="about" className="space-y-2 border-l-4 border-slate-900 pl-4 py-2">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold block">Academic Mission</span>
              <p className="text-sm leading-relaxed text-slate-700 italic">
                &quot;{settings.description || "Educating students to meet outstanding critical requirements across the globe."}&quot;
              </p>
            </section>

            {/* Quick specifications table */}
            <div className="grid grid-cols-2 gap-4 border p-4 bg-slate-50 text-xs">
              <div>
                <span className="text-orange-600 font-bold">Category:</span> {settings.industry}
              </div>
              <div>
                <span className="text-orange-600 font-bold">Coordinates:</span> {settings.physicalAddress || 'Accra, Ghana'}
              </div>
              <div>
                <span className="text-orange-600 font-bold">Registrar Liaison:</span> {settings.contactEmail || 'office@school.edu'}
              </div>
              <div>
                <span className="text-orange-600 font-bold">Administrative Line:</span> {settings.phoneNumber || '+233-00'}
              </div>
            </div>

            {/* Notices Announcements list */}
            {activeFeatures.includes('notices') && (
              <section id="announcements" className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b pb-1">Circular Bulletin Board</h3>
                <div className="space-y-4">
                  {STATIC_ANNOUNCEMENTS.map((ann, i) => (
                    <div key={i} className="text-xs space-y-1">
                      <span className="text-[10px] text-slate-400">{ann.date} &mdash; [{ann.category}]</span>
                      <h4 className="font-bold text-slate-900">{ann.title}</h4>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Active modules status strip */}
            <section className="space-y-2 text-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Operational Node Settings</span>
              <ul className="space-y-1">
                {activeFeatures.map(feat => (
                  <li key={feat} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                    <span className="font-semibold uppercase text-[10px]">{feat.replace('_', ' ')}:</span> Active/Verified Registry
                  </li>
                ))}
              </ul>
            </section>

            {/* Form */}
            {activeFeatures.includes('admissions') && (
              <section id="apply" className="space-y-4 border-t pt-8">
                <h3 className="text-xs font-bold text-slate-450 uppercase tracking-widest block text-slate-400">[Intake Form Portal]</h3>

                {appSubmitted ? (
                  <div className="p-4 border-2 border-dashed border-green-300 text-slate-800 text-xs text-center space-y-2">
                    <div className="font-bold">Record Intake Received!</div>
                    <p className="text-[11px]">System has compiled student dossiers. Dispatcher will ping parent email <code>{parentEmail}</code> shortly.</p>
                    <button type="button" onClick={() => setAppSubmitted(false)} className="underline text-[10px] font-bold block mx-auto">Restart</button>
                  </div>
                ) : (
                  <form onSubmit={handleApply} className="space-y-4 border p-4 bg-slate-50/50 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold">STUDENT_NAME *</label>
                        <input 
                          type="text" 
                          required 
                          value={studentName}
                          onChange={e => setStudentName(e.target.value)}
                          className="w-full p-2 border font-mono"
                          placeholder="Elizabeth"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold">INTAKE_GRADE *</label>
                        <select value={studentGrade} onChange={e => setStudentGrade(e.target.value)} className="w-full p-2 border font-mono">
                          <option value="Grade 10">Grade 10</option>
                          <option value="Grade 11">Grade 11</option>
                          <option value="Grade 12">Grade 12</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold">SPONSOR_NAME *</label>
                        <input type="text" required value={parentName} onChange={e => setParentName(e.target.value)} className="w-full p-2 border font-mono" />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold">CONTACT_EMAIL *</label>
                        <input type="email" required value={parentEmail} onChange={e => setParentEmail(e.target.value)} className="w-full p-2 border font-mono" />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold">CONTACT_PHONE *</label>
                        <input type="tel" required value={parentPhone} onChange={e => setParentPhone(e.target.value)} className="w-full p-2 border font-mono" />
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={submittingApp}
                      className="w-full bg-slate-900 border text-white hover:bg-slate-800 transition py-2 font-bold uppercase text-[10px]"
                    >
                      {submittingApp ? 'WRITING...' : 'DISPATCH_APPLICATION_RECORD'}
                    </button>
                  </form>
                )}
              </section>
            )}
          </main>

          <footer className="border-t py-6 text-center text-[10px] text-slate-400 font-mono">
            EduSaaS Tenancy Engine &bull; Host verified: <code>school-{settings.tenantId}.edu</code> &bull; All Rights Reserved.
          </footer>
        </div>
      )}

    </div>
  );
}
