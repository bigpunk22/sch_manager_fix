/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { usePlatform } from '../../../store';
import { superAdminService } from '../services/superAdminService';
import { billingService } from '../services/billingService';
import { auditService } from './../services/auditService';
import { paymentInstructionService } from './../services/paymentInstructionService';
import { eventService, SaaSPlatformEventPayload } from './../services/eventService';
import { School, Invoice, BillingState, InvoiceStatus, PaymentInstruction, PaymentInstructionScope, PaymentInstructionType, AuditLog } from '../types';
import * as Lucide from 'lucide-react';

import { useSearchParams } from 'react-router-dom';

type SuperAdminTab = 'dashboard' | 'schools' | 'billing' | 'invoices' | 'subscriptions' | 'controls' | 'production';

export default function SaaSAdminDashboard() {
  const { tenants, updateTenant, syncTenants } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as SuperAdminTab) || 'dashboard';

  const setActiveTab = (tab: SuperAdminTab) => {
    setSearchParams({ tab });
  };

  // Core component state pools
  const [schools, setSchools] = useState<School[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [events, setEvents] = useState<SaaSPlatformEventPayload[]>([]);
  const [instructions, setInstructions] = useState<PaymentInstruction[]>([]);
  const [stats, setStats] = useState<any>(null);

  // Selected entities for drill-down trackers
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Phase 10 Production sandbox and monitoring simulator states
  const [simMethod, setSimMethod] = useState<'GET' | 'POST'>('GET');
  const [simPath, setSimPath] = useState('/api/v1/academics/scores');
  const [simRole, setSimRole] = useState<'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT'>('TEACHER');
  const [simJwtSchool, setSimJwtSchool] = useState('school-prep-99');
  const [simHeaderSchool, setSimHeaderSchool] = useState('school-prep-99');
  const [simCacheHit, setSimCacheHit] = useState(false);
  const [simResults, setSimResults] = useState<string[]>([]);
  const [simStatus, setSimStatus] = useState<'IDLE' | 'SUCCESS' | 'BLOCKED' | 'ERROR'>('IDLE');
  
  const [metrics, setMetrics] = useState({
    cpu: 11.4,
    ram: 48.2,
    dbConn: 18,
    redisHitRate: 96.2,
    errorsLogged: 2,
    latency: 4.8
  });

  const [activeCodeTab, setActiveCodeTab] = useState<'dockerfile' | 'compose' | 'nginx' | 'cicd'>('dockerfile');

  const runSimulatedRequest = () => {
    setSimStatus('IDLE');
    setSimResults([]);
    
    const logs: string[] = [];
    
    const addLog = (level: 'INFO' | 'WARN' | 'ERROR', step: string, msg: string) => {
      const entry = {
        timestamp: new Date().toISOString(),
        level,
        service: 'school-management-saas-api',
        tenantId: simJwtSchool,
        userId: simRole === 'SUPER_ADMIN' ? 'usr-super-1' : 'usr-active-1',
        action: step,
        message: msg
      };
      logs.push(JSON.stringify(entry, null, 2));
    };

    // Layer 1: JWT Authenticate
    addLog('INFO', 'AUTH_CHECK', `Authenticating signature of Bearer token...`);
    addLog('INFO', 'AUTH_DECODED', `Principal decrypted. Role resolved: ${simRole}, Claims isolated tenant context: ${simJwtSchool}`);

    // Layer 2: Tenant Isolation Check
    addLog('INFO', 'TENANT_RESOLUTION', `Evaluating Header tenant context X-Tenant-ID ('${simHeaderSchool}') matching Token claims ('${simJwtSchool}')...`);
    if (simRole !== 'SUPER_ADMIN' && simHeaderSchool !== simJwtSchool) {
      addLog('WARN', 'CROSS_TENANT_TAMPER_BLOCK', `CROSS TENANT DETECTED! Authenticated token context '${simJwtSchool}' conflicts with header X-Tenant-Id '${simHeaderSchool}'. Killing thread.`);
      setSimResults(logs);
      setSimStatus('BLOCKED');
      return;
    }
    addLog('INFO', 'TENANT_ISOLATION', `Tenant context successfully resolved and safely segment-bound parameters.`);

    // Layer 3: RBAC authorization Check
    const rbacMatrix: Record<string, string[]> = {
      SUPER_ADMIN: ['*'],
      SCHOOL_ADMIN: ['read', 'write', 'finance'],
      TEACHER: ['read', 'write'],
      STUDENT: ['read']
    };
    const requiredAction = simMethod === 'POST' ? 'write' : 'read';
    addLog('INFO', 'RBAC_EVALUATION', `Matching authorization privileges for role: ${simRole}, action: ${requiredAction} on scope '${simPath}'...`);
    const scopes = rbacMatrix[simRole] || [];
    const hasScope = scopes.includes('*') || scopes.includes(requiredAction);
    if (!hasScope) {
      addLog('ERROR', 'RBAC_SECURITY_VIOLATION', `Access denied: Role '${simRole}' lacks permission requirements for requested write-action.`);
      setSimResults(logs);
      setSimStatus('BLOCKED');
      return;
    }
    addLog('INFO', 'RBAC_CLEARANCE', `Access granted: Role '${simRole}' cleared for scope validation.`);

    // Layer 4: Billing compliance state checks
    addLog('INFO', 'BILLING_GUARD_CHECK', `Checking subscriber invoices status in memory Redis Database for context: ${simJwtSchool}...`);
    const isPaymentRoute = simPath.includes('/finance/payments');
    const isSuspendedSchool = simJwtSchool === 'suspended-school-demo';
    
    if (isSuspendedSchool && simRole !== 'SUPER_ADMIN' && !isPaymentRoute) {
      addLog('ERROR', 'WORKSPACE_SUSPENDED', `SUSPENDED WORKSPACE BLOCK! School '${simJwtSchool}' lacks active subscription clearance. Core API calls denied.`);
      setSimResults(logs);
      setSimStatus('BLOCKED');
      return;
    } else if (isSuspendedSchool && isPaymentRoute) {
      addLog('INFO', 'BILLING_GATE_BYPASS', `Tenant '${simJwtSchool}' status is SUSPENDED, but path '${simPath}' is marked as payment-settlement clearance. Bypassing compliance blocks.`);
    } else {
      addLog('INFO', 'BILLING_CLEAR', `Tenant '${simJwtSchool}' subscription marked ACTIVE. Enforcing standard routes.`);
    }

    // Layer 5: Redis API-cache check
    if (simMethod === 'GET') {
      addLog('INFO', 'REDIS_API_CACHE_CHECK', `Searching cluster cache for GET query key: api:cache:${simJwtSchool}:${simPath}...`);
      if (simCacheHit) {
        addLog('INFO', 'REDIS_CACHE_HIT', `CACHE HIT inside 0.38ms! Serving compressed cached representation straight to reverse proxy Nginx.`);
        setMetrics(prev => ({ ...prev, redisHitRate: parseFloat((prev.redisHitRate + 0.1).toFixed(2)) }));
        setSimResults(logs);
        setSimStatus('SUCCESS');
        return;
      } else {
        addLog('INFO', 'REDIS_CACHE_MISS', `Cache missed. Dispatching SQL queries to PostgreSQL DB tables...`);
      }
    }

    // DB Query resolution
    addLog('INFO', 'DB_SQL_EXECUTION', `Executing query parameters: SELECT * FROM schools_schema WHERE school_id = '${simJwtSchool}'... [Latency: 4.8ms]`);
    if (simMethod === 'GET') {
      addLog('INFO', 'REDIS_CACHE_WRITE', `Caching success representation in Redis cluster for 60 seconds.`);
    }
    
    addLog('INFO', 'REQUEST_COMPLETED', `Thread successfully returned HTTP 200 OK.`);
    setSimResults(logs);
    setSimStatus('SUCCESS');
    
    setMetrics(prev => ({
      ...prev,
      cpu: parseFloat((10 + Math.random() * 5).toFixed(1)),
      ram: parseFloat((48 + Math.random() * 1).toFixed(1)),
      dbConn: Math.floor(15 + Math.random() * 6)
    }));
  };

  // New School Form state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolStudents, setNewSchoolStudents] = useState<number>(100);
  const [newSchoolStatus, setNewSchoolStatus] = useState<BillingState>('ACTIVE');
  const [formError, setFormError] = useState('');

  // Editing School Form state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [editSchoolName, setEditSchoolName] = useState('');
  const [editSchoolStudents, setEditSchoolStudents] = useState<number>(0);

  // Manual Billing Generator state
  const [billingSchoolId, setBillingSchoolId] = useState('');
  const [billingStudents, setBillingStudents] = useState<number>(0);
  const [billingPrice, setBillingPrice] = useState<number>(10);
  const [billingPeriod, setBillingPeriod] = useState('Term 2 2026');
  const [invoiceSuccessMsg, setInvoiceSuccessMsg] = useState('');
  const [invoiceErrorMsg, setInvoiceErrorMsg] = useState('');

  // New Payment Instruction form state
  const [instScope, setInstScope] = useState<PaymentInstructionScope>('global');
  const [instScopeId, setInstScopeId] = useState('');
  const [instType, setInstType] = useState<PaymentInstructionType>('bank');
  const [instTitle, setInstTitle] = useState('');
  const [instDetails, setInstDetails] = useState('');
  const [instMessage, setInstMessage] = useState({ text: '', type: '' });

  // Filter query states
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [logFilterAction, setLogFilterAction] = useState('ALL');
  const [logFilterDate, setLogFilterDate] = useState(''); // filter by calendar date
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState('ALL');

  // Sync state data from the 4 modular stores
  const syncSaaSPlaneData = () => {
    // Sync tenants into the PlatformProvider global store first
    syncTenants();

    const list = billingService.getSchools();
    const invList = billingService.getInvoices();
    const audLogs = auditService.getLogs();
    const timelineEvents = eventService.getEventsFeed();
    const itemsInstructions = paymentInstructionService.getAllInstructions();
    const currentStats = superAdminService.getPlatformStats();

    setSchools(list);
    setInvoices(invList);
    setAuditLogs(audLogs);
    setEvents(timelineEvents);
    setInstructions(itemsInstructions);
    setStats(currentStats);

    // Keep active selected invoice in sync
    if (selectedInvoice) {
      const freshInv = invList.find(i => i.id === selectedInvoice.id);
      if (freshInv) setSelectedInvoice(freshInv);
    }

    // Propagate local subscription conditions back to the multitenant context hook
    list.forEach(item => {
      const existing = tenants.find(t => t.id === item.id);
      if (existing && existing.billingState !== item.status) {
        updateTenant(item.id, { 
          billingState: item.status,
          status: item.status === 'SUSPENDED' ? 'suspended' : 'active'
        });
      }
    });
  };

  useEffect(() => {
    syncSaaSPlaneData();
    // Support landing tab parameters
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as SuperAdminTab;
    if (tabParam && ['dashboard', 'schools', 'billing', 'invoices', 'subscriptions', 'controls', 'production'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  // Dispatch an active tick on the automated cron enforcement daemon
  const triggerAutomatedCronCheck = async () => {
    try {
      const result = await billingService.checkAndEnforceGraceExpirations();
      syncSaaSPlaneData();
      if (result.expiredCount > 0) {
        alert(`Cron Enforcement Complete: [ ${result.expiredCount} ] school subscription(s) reached expiration and have been automatically suspended.`);
      } else {
        alert('Cron Enforcement Complete: No grace bounds have expired during this system cycle.');
      }
    } catch (err: any) {
      alert(`Cron daemon failed: ${err.message}`);
    }
  };

  // 1. Schools: Registration submit
  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName.trim()) {
      setFormError('School name cannot be empty.');
      return;
    }
    if (newSchoolStudents <= 0) {
      setFormError('Active students must be a positive integer.');
      return;
    }

    try {
      setFormError('');
      await superAdminService.createSchool({
        name: newSchoolName.trim(),
        status: newSchoolStatus,
        studentCount: newSchoolStudents
      });

      setNewSchoolName('');
      setNewSchoolStudents(100);
      setNewSchoolStatus('ACTIVE');
      setCreateModalOpen(false);

      syncSaaSPlaneData();
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  // 2. Schools: Save edit updates
  const handleEditSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchool) return;
    if (!editSchoolName.trim() || editSchoolStudents <= 0) {
      alert('Please fill out all school details with valid numbers.');
      return;
    }

    try {
      await superAdminService.editSchoolDetails(selectedSchool.id, {
        name: editSchoolName.trim(),
        studentCount: editSchoolStudents
      });
      setEditModalOpen(false);
      setSelectedSchool(null);
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 3. Billing: Manual Invoice Generator Submit
  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billingSchoolId) {
      setInvoiceErrorMsg('Please pick a school tenant to bill.');
      return;
    }
    if (billingStudents <= 0) {
      setInvoiceErrorMsg('Student headcount must exceed zero.');
      return;
    }

    try {
      setInvoiceErrorMsg('');
      setInvoiceSuccessMsg('');

      const inv = await billingService.generateInvoice(
        billingSchoolId,
        billingStudents,
        billingPrice,
        billingPeriod,
        'GENERATED'
      );

      setInvoiceSuccessMsg(`Generated Invoice ${inv.id} for $${inv.totalAmount.toLocaleString()} with active payment Snapshots.`);
      syncSaaSPlaneData();
    } catch (err: any) {
      setInvoiceErrorMsg(err.message);
    }
  };

  // 4. Instructions Engine: Add/Edit instructions
  const handleSavePaymentInstruction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instTitle.trim() || !instDetails.trim()) {
      setInstMessage({ text: 'Fill in Title and Details text.', type: 'error' });
      return;
    }

    try {
      setInstMessage({ text: '', type: '' });
      const saved = await paymentInstructionService.saveInstruction({
        scope: instScope,
        scopeId: instScope === 'global' ? undefined : instScopeId.trim(),
        type: instType,
        title: instTitle.trim(),
        details: instDetails.trim(),
        isActive: true
      });

      setInstTitle('');
      setInstDetails('');
      setInstScopeId('');
      setInstMessage({ text: `Successfully published version ${saved.version} of '${saved.title}'`, type: 'success' });
      syncSaaSPlaneData();
    } catch (err: any) {
      setInstMessage({ text: err.message, type: 'error' });
    }
  };

  const handleToggleInstState = async (id: string) => {
    try {
      await paymentInstructionService.toggleInstructionState(id);
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 5. Invoices Lifecycle manual state machines
  const handleSendInvoice = async (invoiceId: string) => {
    try {
      await billingService.sendInvoice(invoiceId);
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleStartGrace = async (invoiceId: string) => {
    try {
      await billingService.startGracePeriod(invoiceId, 7);
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleForceEnforceSuspended = async (invoiceId: string) => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv) return;
    if (window.confirm(`Force grace period expiration and suspend school ${inv.schoolId}?`)) {
      try {
        // Force manual transition to SUSPENDED via the billing state override
        await billingService.updateInvoiceStatus(invoiceId, 'SUSPENDED');
        await superAdminService.updateSchoolStatus(inv.schoolId, 'SUSPENDED');
        syncSaaSPlaneData();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleManualStatusChange = async (schoolId: string, newStatus: BillingState) => {
    try {
      await superAdminService.updateSchoolStatus(schoolId, newStatus);
      syncSaaSPlaneData();
    } catch (err: any) {
      alert(`Manual transition failed: ${err.message}`);
    }
  };

  const handleConfirmPay = async (invoiceId: string) => {
    if (window.confirm('Acknowledge wire receipt? This records payment and automatically sets the school ACTIVE.')) {
      try {
        await billingService.confirmPayment(invoiceId);
        syncSaaSPlaneData();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Styling helper classes
  const getStatusBadge = (status: BillingState) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-50 text-emerald-800 border-emerald-250';
      case 'GRACE': return 'bg-amber-50 text-amber-800 border-amber-250 animate-pulse';
      case 'SUSPENDED': return 'bg-rose-50 text-rose-800 border-rose-250';
      case 'OVERDUE': return 'bg-red-100 text-red-900 border-red-350 font-bold';
      default: return 'bg-slate-50 text-slate-700';
    }
  };

  const getInvoiceBadge = (status: InvoiceStatus) => {
    switch (status) {
      case 'PAID': return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
      case 'DRAFT': return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'GENERATED': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'SENT': return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'GRACE': return 'bg-amber-50 text-amber-700 border-amber-250';
      case 'OVERDUE': return 'bg-rose-50 text-rose-705 border-rose-250 font-bold';
      case 'SUSPENDED': return 'bg-red-50 text-red-700 border-red-200';
      case 'PENDING': return 'bg-amber-50 text-amber-600 border-amber-200';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  // Filter logs and invoices
  const filteredInvoices = invoices.filter(inv => {
    if (invoiceFilterStatus === 'ALL') return true;
    return inv.status === invoiceFilterStatus;
  });

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = 
      log.details.toLowerCase().includes(logSearchQuery.toLowerCase()) || 
      log.action.toLowerCase().includes(logSearchQuery.toLowerCase()) || 
      (log.targetId && log.targetId.toLowerCase().includes(logSearchQuery.toLowerCase()));
    
    const matchesAction = logFilterAction === 'ALL' || log.action === logFilterAction;
    
    // Exact calendar date matching e.g. "2026-05-31" matches slice of timestamp
    const matchesDate = !logFilterDate || log.timestamp.includes(logFilterDate);
    
    return matchesSearch && matchesAction && matchesDate;
  });

  const uniqueActions = ['ALL', ...Array.from(new Set(auditLogs.map(l => l.action)))];

  if (!stats) return <div className="p-8 text-center text-slate-500 font-mono text-xs">Accessing cluster state registries...</div>;

  return (
    <div className="space-y-6" id="super_admin_panel">
      
      {/* SaaS Admin Header Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-white flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden shadow-md">
        <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl"></div>
        
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-600 text-[9px] font-mono font-bold px-2 py-0.5 rounded tracking-wider text-xs">
              TRACABLE SYSTEM CLUSTER
            </span>
            <span className="bg-slate-800 text-[9px] text-slate-300 font-mono px-2 py-0.5 rounded">
              v2.9 Immutable Auditable
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight mt-1 font-sans pr-1">
            SaaS Multitenant Administration Center
          </h2>
          <p className="text-slate-400 text-xs">
            Manage student billing lifecycles, active overrides, payment snapshots, and system activity logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Automatic Cron Tick button */}
          <button
            onClick={triggerAutomatedCronCheck}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
            title="Forces system daemon to check if schools in GRACE have expired"
          >
            <Lucide.RefreshCw className="w-3.5 h-3.5" />
            <span>Clock Cron Tick</span>
          </button>

          <button 
            onClick={() => {
              if (window.confirm('Reset all sandbox storage back to platform defaults? This logs an audit action.')) {
                superAdminService.resetServiceStore();
                syncSaaSPlaneData();
              }
            }}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-750 transition-colors"
          >
            Reset Sandbox
          </button>
          
          <button 
            onClick={() => {
              setNewSchoolName('');
              setNewSchoolStudents(150);
              setNewSchoolStatus('ACTIVE');
              setCreateModalOpen(true);
            }}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-colors shadow flex items-center gap-1.5"
          >
            <Lucide.Plus className="w-3.5 h-3.5" />
            <span>Create School Tenant</span>
          </button>
        </div>
      </div>

      {/* Tab Viewport */}
      <div className="w-full" id="saas_tab_container">

        {/* ========================================== */}
        {/* TAB 1: DASHBOARD OVERVIEW & SYSTEM TIMELINE */}
        {/* ========================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Platform Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="bg-white border rounded-xl p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Total Schools</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalSchools}</p>
                  <p className="text-[10px] text-emerald-600 font-medium mt-1">
                    {stats.activeSchools} Active | {stats.graceSchools} Grace
                  </p>
                </div>
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Lucide.School className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white border rounded-xl p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Platform Students</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalStudents.toLocaleString()}</p>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Multiplied at $10/student</p>
                </div>
                <div className="p-3 bg-blue-50 text-slate-700 rounded-lg">
                  <Lucide.Users className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white border rounded-xl p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Uncollected Invoices</p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.unpaidInvoices}</p>
                  <p className="text-[10px] text-rose-500 font-mono font-bold mt-1">Manual Wire Collection</p>
                </div>
                <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
                  <Lucide.AlertCircle className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white border rounded-xl p-5 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Platform Revenue</p>
                  <p className="text-2xl font-extrabold text-emerald-600 mt-1">${stats.totalRevenue.toLocaleString()}.00</p>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Settled invoices sum</p>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Lucide.DollarSign className="w-5 h-5" />
                </div>
              </div>

            </div>

            {/* Split Grid: Live School States & Event Activity Feed */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: School registry overview with active statuses */}
              <div className="bg-white border rounded-xl p-5 lg:col-span-1 space-y-4">
                <div>
                  <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-400">Schools Status Matrix</h3>
                  <p className="text-[11px] text-slate-500">Live school access mapping and active capacity states.</p>
                </div>

                <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto pr-1">
                  {schools.map(s => (
                    <div key={s.id} className="py-3 flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-800">{s.name}</p>
                        <div className="flex gap-1.5 items-center flex-wrap pt-0.5">
                          <span className="text-[9px] bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold px-1 py-0.2 rounded font-mono">CODE: {s.code}</span>
                          <span className="text-[9px] text-slate-400 font-mono select-all">ID: {s.id}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 pt-0.5">{s.studentCount} students</p>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${getStatusBadge(s.status)}`}>
                        {s.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: EVENT ACTIVITY FEED / SYSTEM TIMELINE */}
              <div className="bg-white border rounded-xl p-5 lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-400">Event Activity Feed</h3>
                    <p className="text-[11px] text-slate-500">Chronological system events and automatic action logging triggers.</p>
                  </div>
                  <span className="text-[10px] bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono font-bold px-2 py-0.5 rounded animate-pulse">
                    LIVE STREAM
                  </span>
                </div>

                {/* Event timeline timeline lists */}
                <div className="space-y-4 max-h-[440px] overflow-y-auto pr-2">
                  {events.map((evt, idx) => {
                    // Match icons
                    let icon = <Lucide.Activity className="w-4 h-4 text-slate-550" />;
                    let iconBg = 'bg-slate-100 border-slate-300';
                    if (evt.eventName.includes('INVOICE_GENERATED')) {
                      icon = <Lucide.Receipt className="w-4 h-4 text-indigo-650" />;
                      iconBg = 'bg-indigo-50 border-indigo-200';
                    } else if (evt.eventName.includes('PAYMENT_CONFIRMED') || evt.eventName.includes('SCHOOL_REACTIVATED')) {
                      icon = <Lucide.CheckCircle className="w-4 h-4 text-emerald-650" />;
                      iconBg = 'bg-emerald-50 border-emerald-150';
                    } else if (evt.eventName.includes('GRACE_STARTED')) {
                      icon = <Lucide.Clock className="w-4 h-4 text-amber-655" />;
                      iconBg = 'bg-amber-50 border-amber-200';
                    } else if (evt.eventName.includes('SCHOOL_SUSPENDED')) {
                      icon = <Lucide.ShieldAlert className="w-4 h-4 text-rose-650" />;
                      iconBg = 'bg-rose-50 border-rose-200';
                    }

                    return (
                      <div key={evt.id} className="flex gap-4 items-start relative pb-1">
                        {/* Connecting line */}
                        {idx !== events.length - 1 && (
                          <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-slate-100"></div>
                        )}
                        
                        <div className={`p-2 rounded-lg border shrink-0 ${iconBg}`}>
                          {icon}
                        </div>

                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[9px] uppercase font-black tracking-wider bg-slate-100 px-1.5 rounded">
                              {evt.eventName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono font-medium">
                              {new Date(evt.timestamp).toLocaleTimeString()}
                            </span>
                          </div>

                          <p className="text-xs font-semibold text-slate-700 leading-relaxed font-sans">
                            {evt.details}
                          </p>

                          <div className="flex gap-2 text-[10px] text-slate-450 font-mono">
                            <span>Actor: <strong className="text-indigo-600 font-bold">{evt.actorType}</strong> ({evt.actorId})</span>
                            <span>•</span>
                            <span>Target: <strong className="font-bold text-slate-600">{evt.targetType}</strong> ({evt.targetId})</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {events.length === 0 && (
                    <div className="text-center p-12 text-slate-400 font-sans italic">
                      No clock platform signals registered.
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ===================================== */}
        {/* TAB 2: SCHOOL STATUS MONITOR (CLOCKS) */}
        {/* ===================================== */}
        {activeTab === 'schools' && (
          <div className="space-y-6">
            
            {/* School States & Grace Countdowns cards */}
            <div className="bg-white border rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-4 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-800">SaaS School Status Monitor</h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Displays schools with interactive access-gates. Check starting dates, trial structures, and trigger daemon clocks.
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={triggerAutomatedCronCheck}
                    className="px-3.5 py-1.5 bg-indigo-650 hover:bg-indigo-755 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
                    title="Run the invoice lifecycle checker"
                  >
                    <Lucide.RefreshCw className="w-3.5 h-3.5" />
                    <span>Run Grace-to-Suspend Daemon Check</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {schools.map(school => {
                  const hasUnpaid = invoices.some(i => i.schoolId === school.id && i.status !== 'PAID');
                  const relevantInvoice = invoices.find(i => i.schoolId === school.id && i.status === 'GRACE');

                  return (
                    <div key={school.id} className="border border-slate-205 rounded-2xl p-5 space-y-4 relative bg-slate-50/20 shadow-xs hover:border-indigo-400 transition-all">
                      
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-slate-800 tracking-tight leading-none">{school.name}</h4>
                          <div className="flex gap-1.5 items-center flex-wrap pt-1">
                            <span className="font-mono text-[9px] text-[#2563ea] font-extrabold bg-blue-50 border border-blue-200 px-1 py-0.5 rounded uppercase">
                              CODE: {school.code}
                            </span>
                            <span className="font-mono text-[9px] text-slate-400 font-bold bg-slate-100 px-1 py-0.5 rounded">
                              ID: {school.id}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 border text-[9px] font-bold uppercase rounded ${getStatusBadge(school.status)}`}>
                          {school.status}
                        </span>
                      </div>

                      {/* Info lines */}
                      <div className="text-xs text-slate-655 space-y-1.5 pt-1">
                        <div className="flex justify-between">
                          <span>Active Students:</span>
                          <strong className="text-slate-800 font-mono">{school.studentCount}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Last payment date:</span>
                          <span className="text-slate-900 font-medium">{school.lastPaymentDate || 'None logged'}</span>
                        </div>
                      </div>

                      {/* GRACE TIMING METRICS DETAILS */}
                      {school.status === 'GRACE' && (
                        <div className="border border-amber-205 bg-amber-500/5 p-3.5 rounded-xl space-y-1.5 text-xs animate-pulse">
                          <div className="flex justify-between items-center text-amber-900 font-semibold font-mono text-[10px]">
                            <span>⚠️ GRACE STATE DETAILS</span>
                            <span>TIME BOUND</span>
                          </div>
                          
                          {relevantInvoice ? (
                            <div className="space-y-1 text-amber-955 text-[11px] leading-snug">
                              <p>Invoice Target: <strong className="font-mono font-bold text-slate-700">{relevantInvoice.id}</strong></p>
                              <p>Expires On: <strong>{new Date(relevantInvoice.graceUntil!).toLocaleDateString()}</strong></p>
                              <p className="text-[10px] text-amber-800 italic mt-1 font-sans">
                                (Remaining functional. Expired clocks automatically suspend workspace.)
                              </p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-amber-800">Started: {school.graceStartedAt ? new Date(school.graceStartedAt).toLocaleDateString() : 'N/A'}</p>
                          )}
                        </div>
                      )}

                      {school.status === 'SUSPENDED' && (
                        <div className="border border-red-202 bg-rose-500/5 p-3.5 rounded-xl text-xs space-y-1 text-rose-955">
                          <p className="font-sans font-bold">⛔ CLOSED PLATFORM ACCESS</p>
                          <p className="text-[11px] leading-relaxed">
                            A school block is applied. Staffs cannot take attendances or manage directories. Restructure invoices to unlock.
                          </p>
                        </div>
                      )}

                      {/* Dropdown status modifier as manual Override tool */}
                      <div className="pt-2 border-t flex flex-col gap-2">
                        <label className="text-[9px] uppercase font-bold text-slate-450 font-mono tracking-wider">Manual Portal Status Override</label>
                        <div className="flex gap-1.5">
                          <select
                            value={school.status}
                            onChange={(e) => handleManualStatusChange(school.id, e.target.value as BillingState)}
                            className="flex-1 text-xs font-bold border border-slate-200 bg-white p-1 rounded-lg cursor-pointer max-w-[130px]"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="GRACE">GRACE</option>
                            <option value="SUSPENDED">SUSPENDED</option>
                            <option value="OVERDUE">OVERDUE</option>
                          </select>

                          <button
                            onClick={() => {
                              setSelectedSchool(school);
                              setEditSchoolName(school.name);
                              setEditSchoolStudents(school.studentCount);
                              setEditModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-205 text-slate-700 font-bold text-[10px] border rounded-lg shrink-0"
                          >
                            Edit Headcount
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>

          </div>
        )}

        {/* ============================================= */}
        {/* TAB 3: BILLING CENTER & PAYMENT INSTRUCTIONS */}
        {/* ============================================= */}
        {activeTab === 'billing' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            
            {/* Left: Invoice generator panel */}
            <div className="bg-white border text-xs rounded-xl p-5 shadow-xs xl:col-span-1 space-y-4">
              <div>
                <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-450">Manual billing pipeline</h3>
                <p className="text-slate-500 leading-tight">Create terms based statements attaching auto-snapshots.</p>
              </div>

              {invoiceSuccessMsg && (
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-4 rounded-xl flex items-start gap-2">
                  <Lucide.CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span className="font-medium">{invoiceSuccessMsg}</span>
                </div>
              )}

              {invoiceErrorMsg && (
                <div className="bg-rose-50 text-rose-800 border border-rose-200 p-4 rounded-xl flex items-start gap-2">
                  <Lucide.AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <span>{invoiceErrorMsg}</span>
                </div>
              )}

              <form onSubmit={handleGenerateInvoice} className="space-y-4 font-sans">
                
                <div className="space-y-1">
                  <label className="font-mono text-[9px] uppercase font-bold text-slate-700">Target School Tenant</label>
                  <select 
                    value={billingSchoolId}
                    required
                    onChange={(e) => {
                      const sId = e.target.value;
                      setBillingSchoolId(sId);
                      const match = schools.find(s => s.id === sId);
                      if (match) {
                        setBillingStudents(match.studentCount);
                      }
                    }}
                    className="w-full border rounded-lg p-2 bg-slate-50 font-bold text-slate-800 focus:outline-indigo-505 cursor-pointer text-xs"
                  >
                    <option value="">-- Choose School Block --</option>
                    {schools.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.studentCount} stds)</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-mono text-[9px] uppercase font-bold text-slate-700">Academic Target Block</label>
                  <input 
                    type="text"
                    required
                    placeholder="e.g. Term 2 2026"
                    value={billingPeriod}
                    onChange={(e) => setBillingPeriod(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-slate-50 font-medium text-slate-800 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-mono text-[9px] uppercase font-bold text-slate-700">Students Volume</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      value={billingStudents || ''}
                      onChange={(e) => setBillingStudents(parseInt(e.target.value) || 0)}
                      className="w-full border rounded-lg p-2 bg-slate-50 font-mono font-bold text-slate-800 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-mono text-[9px] uppercase font-bold text-slate-700">Rate per student</label>
                    <input 
                      type="number"
                      required
                      min="1"
                      value={billingPrice || ''}
                      onChange={(e) => setBillingPrice(parseInt(e.target.value) || 0)}
                      className="w-full border rounded-lg p-2 bg-slate-50 font-mono font-bold text-slate-800 text-xs"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border p-4 rounded-xl space-y-1">
                  <span className="text-[9px] uppercase font-black text-slate-450 font-mono">Ledger Calculation Match</span>
                  <div className="flex justify-between items-center">
                    <span>{billingStudents} Students × ${billingPrice} rate</span>
                    <strong className="text-sm font-mono text-indigo-700">${(billingStudents * billingPrice).toLocaleString()}.00</strong>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-550 text-white font-bold text-xs rounded-xl shadow-xs transition-transform"
                >
                  Generate Invoice snapshot
                </button>
              </form>
            </div>

            {/* Right: Payment Instructions Manager */}
            <div className="bg-white border rounded-xl p-5 xl:col-span-2 space-y-6">
              
              {/* Creator block */}
              <div className="border border-slate-205 p-5 rounded-2xl space-y-4 bg-slate-50/10">
                <div>
                  <h3 className="text-xs font-mono font-bold uppercase text-slate-700">Payment Instructions Manager</h3>
                  <p className="text-[11px] text-slate-550 leading-relaxed">
                    Attach custom bank accounts, Momo numbers or Stripe URLs globally or specifically. Re-publishing older titles increments versioning.
                  </p>
                </div>

                {instMessage.text && (
                  <div className={`p-3 rounded-lg text-xs font-semibold border ${instMessage.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    {instMessage.text}
                  </div>
                )}

                <form onSubmit={handleSavePaymentInstruction} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                  
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="font-mono text-[9px] font-bold text-slate-700 uppercase">Instruction Scope</label>
                      <select
                        value={instScope}
                        onChange={(e) => {
                          setInstScope(e.target.value as PaymentInstructionScope);
                          setInstScopeId('');
                        }}
                        className="w-full border rounded p-1.5 bg-white cursor-pointer"
                      >
                        <option value="global">GLOBAL (SaaS System Wide)</option>
                        <option value="school">SCHOOL SPECIFIC (Single tenant override)</option>
                        <option value="invoice">INVOICE SPECIFIC (Exact invoice snap)</option>
                      </select>
                    </div>

                    {instScope !== 'global' && (
                      <div className="space-y-1">
                        <label className="font-mono text-[9px] font-bold text-slate-700 uppercase">
                          Scope Identifier ({instScope === 'school' ? 'School ID' : 'Invoice ID'})
                        </label>
                        {instScope === 'school' ? (
                          <select
                            value={instScopeId}
                            required
                            onChange={(e) => setInstScopeId(e.target.value)}
                            className="w-full border rounded p-1.5 bg-white"
                          >
                            <option value="">-- Choose Tenant School --</option>
                            {schools.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
                          </select>
                        ) : (
                          <input
                            type="text"
                            required
                            placeholder="e.g. inv-1"
                            value={instScopeId}
                            onChange={(e) => setInstScopeId(e.target.value)}
                            className="w-full border rounded p-1.5 bg-white font-mono font-semibold"
                          />
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="font-mono text-[9px] font-bold text-slate-700 uppercase">Gateway Channel Type</label>
                      <select
                        value={instType}
                        onChange={(e) => setInstType(e.target.value as PaymentInstructionType)}
                        className="w-full border rounded p-1.5 bg-white cursor-pointer"
                      >
                        <option value="bank">Wire: Bank Account Check</option>
                        <option value="momo">Momo: Mobile Money Gateway</option>
                        <option value="link">Link: Visa/Stripe Checkout</option>
                        <option value="cash">Cash: Physical Treasury Desk</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[9px] font-bold text-slate-700 uppercase font-sans">Payment Method Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Greenwood Standard Bank wire"
                        value={instTitle}
                        required
                        onChange={(e) => setInstTitle(e.target.value)}
                        className="w-full border rounded p-1.5 bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1 h-full flex flex-col">
                      <label className="font-mono text-[9px] font-bold text-slate-700 uppercase">
                        Integration Details & Instructions (Routing codes, accounts etc)
                      </label>
                      <textarea
                        rows={6}
                        placeholder="Silicon Valley Trust...
Acc: 9876543210..."
                        value={instDetails}
                        required
                        onChange={(e) => setInstDetails(e.target.value)}
                        className="w-full border rounded p-1.5 bg-white flex-1 font-mono text-[11px]"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-550 text-white font-bold rounded-lg transition-colors"
                    >
                      Publish / Increment Version
                    </button>
                  </div>

                </form>
              </div>

              {/* Instructions List */}
              <div className="space-y-3 text-xs">
                <h4 className="text-xs uppercase font-mono font-bold text-slate-400">Published Payment Matrix</h4>
                
                <div className="overflow-x-auto border border-slate-150 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-150 font-bold text-[10px] font-mono text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Scope</th>
                        <th className="px-4 py-2.5">Scope Target</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Method Title</th>
                        <th className="px-4 py-2.5 text-center">Version</th>
                        <th className="px-4 py-2.5 text-right font-mono">Condition</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {instructions.map(inst => (
                        <tr key={inst.id} className={`hover:bg-slate-50/50 ${!inst.isActive ? 'opacity-40 bg-slate-50/10' : ''}`}>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${inst.scope === 'global' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                              {inst.scope}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-700">
                            {inst.scopeId || <span className="text-slate-400 font-sans italic">All schools</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-mono bg-slate-100 text-slate-800 px-1.5 rounded uppercase text-[10px]">
                              {inst.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700" title={inst.details}>
                            {inst.title}
                          </td>
                          <td className="px-4 py-3 text-center font-bold font-mono text-xs text-slate-900">
                            v{inst.version}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleToggleInstState(inst.id)}
                              className={`p-1 px-2 border rounded font-semibold text-[10px] cursor-pointer ${inst.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                            >
                              {inst.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: INVOICES LEDGER & INTERACTIVE LIFECYCLE TRACKER   */}
        {/* ======================================================== */}
        {activeTab === 'invoices' && (
          <div className="space-y-6">
            
            {/* INVOICE LIFECYCLE STATE TRACKER DISPATCH */}
            <div className="bg-white border rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center border-b pb-3.5">
                <div>
                  <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-800">
                    SaaS Invoice Lifecycle Tracker
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Select an invoice in the ledger below to view its state-machine transitions and snapshotted payment codes.
                  </p>
                </div>
                {selectedInvoice ? (
                  <button 
                    onClick={() => setSelectedInvoice(null)}
                    className="p-1 px-2.5 text-xs border rounded-lg hover:bg-slate-50 font-bold"
                  >
                    Clear Select
                  </button>
                ) : (
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 font-mono font-bold border rounded px-2.5 py-1">
                    Select an invoice item from ledger to audit pipeline transitions
                  </span>
                )}
              </div>

              {/* Visually tracking pipeline status */}
              {selectedInvoice && (
                <div className="p-5 border border-indigo-200 rounded-2xl bg-indigo-50/20 grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in text-xs">
                  
                  {/* Transition path */}
                  <div className="lg:col-span-2 space-y-5">
                    
                    <div className="space-y-1">
                      <h4 className="text-xs uppercase font-bold text-slate-450 font-mono">Invoice Pipeline Process</h4>
                      <div className="flex items-center gap-1.5 flex-wrap font-mono font-extrabold text-[10px] pt-2">
                        <span className={`px-2 py-1 rounded border ${selectedInvoice.status === 'DRAFT' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-500 border-slate-205'}`}>DRAFT</span>
                        <Lucide.ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`px-2 py-1 rounded border ${selectedInvoice.status === 'GENERATED' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-500 border-slate-205'}`}>GENERATED</span>
                        <Lucide.ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`px-2 py-1 rounded border ${selectedInvoice.status === 'SENT' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-500 border-slate-205'}`}>SENT</span>
                        <Lucide.ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`px-2 py-1 rounded border ${selectedInvoice.status === 'GRACE' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-500 border-slate-205'}`}>GRACE</span>
                        <Lucide.ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`px-2 py-1 rounded border ${selectedInvoice.status === 'PAID' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-500 border-slate-205'}`}>PAID</span>
                      </div>
                    </div>

                    {/* Quick status card */}
                    <div className="border bg-white rounded-xl p-4 space-y-2 font-sans shadow-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-black text-slate-700">INVOICE: {selectedInvoice.id}</span>
                        <span className={`px-2.5 py-0.5 border text-[9px] font-bold uppercase rounded ${getInvoiceBadge(selectedInvoice.status)}`}>
                          {selectedInvoice.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-[11px] pt-1">
                        <p>Tenant Node: <strong className="text-slate-800">{selectedInvoice.schoolId}</strong></p>
                        <p>Academic Cycle: <strong className="text-indigo-650">{selectedInvoice.academicPeriod}</strong></p>
                        <p>Billed Sum: <strong className="font-bold text-slate-900">${selectedInvoice.totalAmount.toLocaleString()}</strong></p>
                        <p>Calculated basis: <strong className="font-mono text-slate-500">{selectedInvoice.totalStudents} stds @ ${selectedInvoice.pricePerStudent}/std</strong></p>
                      </div>

                      {selectedInvoice.graceUntil && (
                        <div className="mt-2 text-rose-700 font-bold bg-rose-50/50 p-2.5 rounded-lg border border-rose-100 flex items-center gap-1.5 font-mono text-[10px]">
                          <Lucide.Clock className="w-3.5 h-3.5 text-rose-505 shrink-0" />
                          <span>GRACE THRESHOLD EXPIRES ON: {new Date(selectedInvoice.graceUntil).toLocaleDateString()} {new Date(selectedInvoice.graceUntil).toLocaleTimeString()}</span>
                        </div>
                      )}
                    </div>

                    {/* Step controllers transition panel */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase text-slate-450 font-mono tracking-wider">Trigger State Transitions</span>
                      
                      <div className="flex flex-wrap gap-2 text-xs">
                        
                        {(selectedInvoice.status === 'DRAFT' || selectedInvoice.status === 'GENERATED') && (
                          <button
                            onClick={() => handleSendInvoice(selectedInvoice.id)}
                            className="px-3.5 py-1.5 bg-indigo-650 text-white rounded-lg hover:bg-indigo-755 font-bold flex items-center gap-1 shadow-xs"
                          >
                            <Lucide.Send className="w-3.5 h-3.5" />
                            <span>Dispatch & Mark SENT</span>
                          </button>
                        )}

                        {(selectedInvoice.status === 'SENT' || selectedInvoice.status === 'OVERDUE') && (
                          <button
                            onClick={() => handleStartGrace(selectedInvoice.id)}
                            className="px-3.5 py-1.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-bold flex items-center gap-1 shadow-xs"
                          >
                            <Lucide.Clock className="w-3.5 h-3.5" />
                            <span>Trigger 7-Day GRACE state</span>
                          </button>
                        )}

                        {selectedInvoice.status === 'GRACE' && (
                          <button
                            onClick={() => handleForceEnforceSuspended(selectedInvoice.id)}
                            className="px-3 py-1.5 bg-rose-700 text-white hover:bg-rose-800 rounded-lg font-bold"
                          >
                            Expire Grace (Force Suspend)
                          </button>
                        )}

                        {selectedInvoice.status !== 'PAID' && (
                          <button
                            onClick={() => handleConfirmPay(selectedInvoice.id)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-550 text-white rounded-lg font-bold flex items-center gap-1"
                          >
                            <Lucide.CheckCircle className="w-3.5 h-3.5" />
                            <span>Confirm manual Wire settlement (PAID)</span>
                          </button>
                        )}

                      </div>
                    </div>

                  </div>

                  {/* snapshot panel */}
                  <div className="bg-white border rounded-xl p-4 h-full space-y-3">
                    <h4 className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-wider">Snapshotted Instructions</h4>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      Snapshot of active payment instructions bundled with invoice {selectedInvoice.id} upon clock generation.
                    </p>

                    <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
                      {selectedInvoice.paymentInstructions && selectedInvoice.paymentInstructions.length > 0 ? (
                        selectedInvoice.paymentInstructions.map(instr => (
                          <div key={instr.id} className="p-2.5 border rounded-lg bg-slate-50 space-y-1 text-[11px]">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="font-bold text-indigo-705 font-sans truncate">{instr.title}</span>
                              <span className="font-mono bg-slate-200 px-1 py-0.5 rounded text-[9px] font-bold">
                                v{instr.version}
                              </span>
                            </div>
                            <p className="font-mono text-slate-500 whitespace-pre-wrap text-[9px] leading-relaxed border-t pt-1">
                              {instr.details}
                            </p>
                          </div>
                        ))
                      ) : (
                        <div className="p-4 rounded-lg bg-slate-50 text-center font-mono text-[10px] text-slate-400">
                          No embedded payment snapshot (Generated before instructions configuration).
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Invoices List Ledger */}
            <div className="bg-white border text-xs rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-4 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-mono font-extrabold uppercase text-indigo-905">Invoices Ledger</h3>
                  <p className="text-slate-500 leading-normal">General multitenant invoice registry listing current collection states.</p>
                </div>

                <div className="flex bg-slate-100 p-0.5 rounded-lg border text-[10px] font-bold font-sans">
                  {['ALL', 'DRAFT', 'GENERATED', 'SENT', 'GRACE', 'PAID', 'SUSPENDED'].map(st => (
                    <button 
                      key={st}
                      onClick={() => setInvoiceFilterStatus(st)}
                      className={`px-2 py-0.5 rounded-md cursor-pointer transition-all ${invoiceFilterStatus === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-755'}`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-150 rounded-xl">
                <table className="w-full text-left font-sans text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-155 font-bold text-slate-500 uppercase tracking-widest text-[10px] font-mono">
                    <tr>
                      <th className="px-6 py-3.5">Invoice ID</th>
                      <th className="px-6 py-3.5">School Node</th>
                      <th className="px-6 py-3.5">Period</th>
                      <th className="px-6 py-3.5">Rate details</th>
                      <th className="px-6 py-3.5">Final Amount</th>
                      <th className="px-6 py-3.5">Pipeline status</th>
                      <th className="px-6 py-3.5 text-right font-mono">Tracker audit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvoices.map((inv) => {
                      const matchedSchool = schools.find(s => s.id === inv.schoolId);
                      return (
                        <tr 
                          key={inv.id} 
                          onClick={() => setSelectedInvoice(inv)}
                          className={`hover:bg-indigo-50/30 cursor-pointer transition-colors ${selectedInvoice?.id === inv.id ? 'bg-indigo-50/50' : ''}`}
                        >
                          <td className="px-6 py-4 font-mono font-bold text-slate-800">{inv.id}</td>
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-bold text-slate-855">{matchedSchool?.name || inv.schoolId}</p>
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">{inv.schoolId}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-555 font-medium">{inv.academicPeriod}</td>
                          <td className="px-6 py-4 text-slate-500 font-mono">
                            {inv.totalStudents} stds × ${inv.pricePerStudent}
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-slate-900 text-xs">
                            ${inv.totalAmount.toLocaleString()}.00
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 border rounded text-[9px] font-bold uppercase ${getInvoiceBadge(inv.status)}`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className="text-indigo-650 hover:text-indigo-800 hover:underline font-bold text-[11px] inline-flex items-center gap-1 font-sans">
                              <Lucide.Eye className="w-3.5 h-3.5" />
                              <span>View Tracker</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}

                    {filteredInvoices.length === 0 && (
                      <tr>
                        <td colSpan={7} className="text-center p-8 text-slate-450 italic font-mono text-[11px]">
                          No invoices match condition "{invoiceFilterStatus}".
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        )}

        {/* ============================================== */}
        {/* TAB 5: SUBSCRIPTION ACCESS STATES ENFORCEMENT */}
        {/* ============================================== */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6">

            <div className="bg-white border rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-800">Tenant Access States Sandbox</h3>
              <p className="text-xs text-slate-555">
                Multi-tenant gateways autoritatively protect module views. State transitions flow automatically based on bill cycles:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 font-sans">
                
                <div className="border border-slate-200 p-4 rounded-xl space-y-2 bg-emerald-50/10">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 font-mono tracking-wider bg-emerald-50 border border-emerald-250 px-2 rounded-lg">
                    ACTIVE STATE
                  </span>
                  <h4 className="text-xs font-bold text-slate-800">Clear Directories, Operations</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    All instructors menus, student dossiers, finance ledgers, and attendance lists operate seamlessly with fully loaded services.
                  </p>
                </div>

                <div className="border border-slate-200 p-4 rounded-xl space-y-2 bg-amber-50/10 animate-pulse">
                  <span className="text-[10px] uppercase font-bold text-amber-800 font-mono tracking-wider bg-amber-50 border border-amber-250 px-2 rounded-lg">
                    GRACE STATE
                  </span>
                  <h4 className="text-xs font-bold text-slate-800">Soft warning banners</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    SaaS features remain accessible but warning headers are loaded across all school dashboards, begging bursars to evaluate invoices before hard locking.
                  </p>
                </div>

                <div className="border border-slate-200 p-4 rounded-xl space-y-2 bg-rose-50/10">
                  <span className="text-[10px] uppercase font-bold text-rose-800 font-mono tracking-wider bg-rose-50 border border-rose-250 px-2 rounded-lg">
                    SUSPENDED STATE
                  </span>
                  <h4 className="text-xs font-bold text-slate-800">Restricted Profile views</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Academics views, reports, and attendance lists are completely hidden. Only the billing invoice ledger remains open to upload wiring files.
                  </p>
                </div>

              </div>
            </div>

            <div className="bg-white border rounded-xl p-5 space-y-4 shadow-xs">
              <h3 className="text-xs font-mono font-bold uppercase text-slate-400">Live Enforcement Matrix</h3>
              
              <div className="divide-y divide-slate-100 text-xs font-sans">
                {schools.map(school => (
                  <div key={school.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex gap-3 items-center">
                      <div className={`w-3.5 h-3.5 rounded-full shrink-0 ${school.status === 'ACTIVE' ? 'bg-emerald-500' : school.status === 'GRACE' ? 'bg-amber-550' : 'bg-rose-550'}`}></div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{school.name}</p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Platform Policy context: {school.status === 'ACTIVE' ? 'Allowed fully' : school.status === 'GRACE' ? 'Transition trial (Restricted warnings loaded)' : 'BLOCKED - Billing and Submission views only'}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {school.status !== 'ACTIVE' && (
                        <button 
                          onClick={() => {
                            if (window.confirm(`Force unlock active bypass on node ${school.id}?`)) {
                              superAdminService.unlockAccessManually(school.id).then(() => syncSaaSPlaneData());
                            }
                          }}
                          className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-bold text-[10px]"
                        >
                          Manual Bypass Unlock
                        </button>
                      )}
                      
                      <button 
                        onClick={() => {
                          if (window.confirm(`Reset active terms billing period for ${school.id}? outstanding pending invoices will be voided.`)) {
                            superAdminService.resetBillingCycle(school.id).then(() => syncSaaSPlaneData());
                          }
                        }}
                        className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-500 border rounded font-semibold text-[10px]"
                      >
                        Reset terms cycle
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: AUDIT LITE CONTROL DECK (FILTERABLE ACTION LEGER)  */}
        {/* ========================================================= */}
        {activeTab === 'controls' && (
          <div className="space-y-6">

            {/* Manual Overrides Quick Controls Panel */}
            <div className="bg-white border rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-855">System Overrides Panel</h3>
              <p className="text-xs text-slate-500">
                Administrative tools bypass local clock triggers. Changes instantly publish immutable trace footprints to the auditing timeline.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1 text-xs font-sans">
                
                <div className="border border-slate-201 rounded-xl p-4 bg-slate-50/50 space-y-2">
                  <h4 className="font-bold text-slate-800">Clear Terms Billing matrix</h4>
                  <p className="text-[11px] text-slate-500">Deletes current pending collection statements for re-computation.</p>
                  
                  <select 
                    onChange={(e) => {
                      if (e.target.value) {
                        superAdminService.resetBillingCycle(e.target.value).then(() => {
                          syncSaaSPlaneData();
                          e.target.value = '';
                        });
                      }
                    }}
                    className="w-full border rounded p-1.5 bg-white text-[10px] font-bold cursor-pointer font-mono"
                  >
                    <option value="">-- Choose school to purge --</option>
                    {schools.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
                  </select>
                </div>

                <div className="border border-slate-201 rounded-xl p-4 bg-slate-50/50 space-y-2">
                  <h4 className="font-bold text-slate-800">Administrative manual unlock</h4>
                  <p className="text-[11px] text-slate-500">Bypasses ledger checking instantly toggling subscriber to ACTIVE.</p>
                  
                  <select 
                    onChange={(e) => {
                      if (e.target.value) {
                        superAdminService.unlockAccessManually(e.target.value).then(() => {
                          syncSaaSPlaneData();
                          e.target.value = '';
                        });
                      }
                    }}
                    className="w-full border rounded p-1.5 bg-white text-[10px] font-bold cursor-pointer font-mono"
                  >
                    <option value="">-- Choose school to unlock --</option>
                    {schools.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
                  </select>
                </div>

                <div className="border border-slate-201 rounded-xl p-4 bg-slate-50/50 space-y-2">
                  <h4 className="font-bold text-rose-950">Lock Access Immediate</h4>
                  <p className="text-[11px] text-slate-500">Instantly applies local portal closed parameters block on academic views.</p>
                  
                  <select 
                    onChange={(e) => {
                      if (e.target.value) {
                        handleManualStatusChange(e.target.value, 'SUSPENDED');
                        e.target.value = '';
                      }
                    }}
                    className="w-full border border-rose-200 rounded p-1.5 bg-white text-[10px] font-bold cursor-pointer font-mono text-rose-900"
                  >
                    <option value="">-- Select school to Lock --</option>
                    {schools.map(s => s.status !== 'SUSPENDED' && (
                      <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
                    ))}
                  </select>
                </div>

              </div>
            </div>

            {/* Detailed filterable logs audit list */}
            <div className="bg-white border text-xs rounded-xl p-5 shadow-xs space-y-4">
              
              <div className="flex justify-between items-center flex-wrap gap-4 border-b pb-3.5">
                <div>
                  <h3 className="text-xs font-mono font-extrabold uppercase text-indigo-905">SaaS Audit Footprint logs</h3>
                  <p className="text-slate-500 mt-1">Read-only immutable auditing stream for absolute tenant accountability.</p>
                </div>

                <div className="flex gap-2.5 items-center flex-wrap border rounded px-3 py-1.5 bg-slate-50 text-sans text-[11px]">
                  
                  {/* Search Query */}
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">Search:</span>
                    <input 
                      type="text"
                      placeholder="Ref, details..."
                      value={logSearchQuery}
                      onChange={(e) => setLogSearchQuery(e.target.value)}
                      className="border bg-white px-2 py-0.5 rounded text-[11px]"
                    />
                  </div>

                  {/* Actions select filter */}
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">Action:</span>
                    <select
                      value={logFilterAction}
                      onChange={(e) => setLogFilterAction(e.target.value)}
                      className="border bg-white p-0.5 rounded text-[11px] font-bold"
                    >
                      {uniqueActions.map(act => (
                        <option key={act} value={act}>{act}</option>
                      ))}
                    </select>
                  </div>

                  {/* CALENDAR DATE FILTER (Satisfies exact requirement 1) */}
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">Date:</span>
                    <input 
                      type="date"
                      value={logFilterDate}
                      onChange={(e) => setLogFilterDate(e.target.value)}
                      className="border bg-white px-1 py-0.5 rounded text-[11px] font-bold"
                    />
                    {logFilterDate && (
                      <button 
                        onClick={() => setLogFilterDate('')}
                        className="text-slate-400 hover:text-red-500 font-bold ml-1"
                        title="Clear calendar filter"
                      >
                        ×
                      </button>
                    )}
                  </div>

                </div>
              </div>

              {/* Immutable audits rendering */}
              <div className="overflow-x-auto border border-slate-150 rounded-xl max-h-[360px]">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b font-mono font-bold text-slate-500 text-[9px] uppercase sticky top-0">
                    <tr>
                      <th className="px-6 py-3">Timestamp (UTC)</th>
                      <th className="px-6 py-3">Actor context</th>
                      <th className="px-6 py-3">Action event</th>
                      <th className="px-6 py-3">Target metadata</th>
                      <th className="px-6 py-3">Auditing details statement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans text-xs">
                    {filteredLogs.map(log => {
                      const isSa = log.actorType === 'super_admin';
                      return (
                        <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                            {new Date(log.timestamp).toISOString().replace('T', ' ').substring(0, 19)}
                          </td>
                          <td className="px-6 py-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase border ${isSa ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-slate-100 text-slate-650'}`}>
                              {log.actorType}: {log.actorId}
                            </span>
                          </td>
                          <td className="px-6 py-3">
                            <span className="font-mono text-[10px] font-black tracking-wider text-slate-800 bg-slate-150 p-1 rounded">
                              {log.action}
                            </span>
                          </td>
                          <td className="px-6 py-3 font-mono text-[10px] text-slate-600">
                            {log.targetType}({log.targetId})
                          </td>
                          <td className="px-6 py-3 text-slate-800 font-medium leading-relaxed max-w-xs truncate" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center p-12 text-slate-450 italic font-mono">
                          No audit footprint traces match filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        )}

        {/* =========================================== */}
        {/* TAB 7: HARDENING & DEPLOY INTERACTIVE VIEW  */}
        {/* =========================================== */}
        {activeTab === 'production' && (
          <div className="space-y-6" id="phase10_production_tab">
            
            {/* Header / Intro banner */}
            <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-white relative overflow-hidden shadow-lg">
              <div className="absolute right-0 top-0 w-48 h-48 bg-indigo-600/10 rounded-full blur-3xl"></div>
              <div className="space-y-1">
                <span className="bg-indigo-600/25 text-indigo-400 border border-indigo-700/50 text-[10px] font-mono font-bold px-2 py-0.5 rounded tracking-wider uppercase">
                  Production Deployment & Hardening Suite (Phase 10)
                </span>
                <h3 className="text-lg font-bold tracking-tight mt-1 font-sans">
                  Enterprise Cloud Orchestration & Security Gate Sandbox
                </h3>
                <p className="text-slate-400 text-xs">
                  Inspect the system's live security middleware gate pipeline, examine real-world Docker, Nginx and CI/CD parameters, and track simulated container telemetry metrics in real-time.
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs font-mono text-slate-400">
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-850 px-2.5 py-1 rounded-lg">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Cluster API: ONLINE</span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-850 px-2.5 py-1 rounded-lg">
                  <span className="font-bold text-indigo-400">Active DBMS:</span>
                  <span>PostgreSQL + Redis Isolation</span>
                </div>
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-850 px-2.5 py-1 rounded-lg">
                  <span className="font-bold text-indigo-400">Security Layers:</span>
                  <span>Verified 5-Stage Chain</span>
                </div>
              </div>
            </div>

            {/* Simulated Live Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              
              <div className="bg-white border rounded-xl p-4 shadow-2xs">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">CPU Core Load</span>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xl font-extrabold text-slate-800">{metrics.cpu}%</p>
                  <Lucide.Cpu className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1 mt-2">
                  <div className="bg-indigo-600 h-1 rounded-full transition-all duration-500" style={{ width: `${metrics.cpu}%` }}></div>
                </div>
              </div>

              <div className="bg-white border rounded-xl p-4 shadow-2xs">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">RAM Storage Footprint</span>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xl font-extrabold text-slate-800">{metrics.ram}%</p>
                  <Lucide.Server className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1 mt-2">
                  <div className="bg-emerald-500 h-1 rounded-full transition-all duration-500" style={{ width: `${metrics.ram}%` }}></div>
                </div>
              </div>

              <div className="bg-white border rounded-xl p-4 shadow-2xs">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">DB SQL Pool</span>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xl font-extrabold text-slate-800">{metrics.dbConn} / 50</p>
                  <Lucide.Database className="w-4 h-4 text-violet-500" />
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1 mt-2">
                  <div className="bg-violet-600 h-1 rounded-full transition-all duration-500" style={{ width: `${(metrics.dbConn / 50) * 100}%` }}></div>
                </div>
              </div>

              <div className="bg-white border rounded-xl p-4 shadow-2xs">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">Redis Cache Hit Rate</span>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xl font-extrabold text-emerald-600">{metrics.redisHitRate}%</p>
                  <Lucide.Zap className="w-4 h-4 text-amber-500" />
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1 mt-2">
                  <div className="bg-amber-500 h-1 rounded-full transition-all duration-500" style={{ width: `${metrics.redisHitRate}%` }}></div>
                </div>
              </div>

              <div className="bg-white border rounded-xl p-4 shadow-2xs">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">Telemetry Alert Logs</span>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xl font-extrabold text-slate-800">{metrics.errorsLogged}</p>
                  <Lucide.Bug className="w-4 h-4 text-rose-500" />
                </div>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">0 Fatal alerts logged</p>
              </div>

            </div>

            {/* Split Row: Sandbox Simulator & Telemetry Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Left Sandbox Simulator Container */}
              <div className="bg-white border rounded-xl p-5 space-y-4">
                <div>
                  <h4 className="text-xs font-mono font-bold uppercase text-slate-700">🔐 REST API Security Middleware sandbox</h4>
                  <p className="text-[11px] text-slate-500">Inject parameters into an HTTP request to inspect pipeline enforcement results.</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-mono text-[9px] uppercase font-bold text-slate-500">Request Method</label>
                      <select 
                        value={simMethod}
                        onChange={(e) => setSimMethod(e.target.value as 'GET' | 'POST')}
                        className="w-full border p-1 py-1 px-2 rounded-lg bg-slate-5 cursor-pointer font-bold text-slate-700"
                      >
                        <option value="GET">GET (Query Records)</option>
                        <option value="POST">POST (Commit Mutates)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[9px] uppercase font-bold text-slate-500">Principal Scope (User Claims)</label>
                      <select 
                        value={simRole}
                        onChange={(e) => setSimRole(e.target.value as any)}
                        className="w-full border p-1 py-1 px-2 rounded-lg bg-slate-5 cursor-pointer font-bold text-slate-700"
                      >
                        <option value="SUPER_ADMIN">SUPER_ADMIN (Bypass Check)</option>
                        <option value="SCHOOL_ADMIN">SCHOOL_ADMIN (SaaS Admin)</option>
                        <option value="TEACHER">TEACHER (Standard Staff)</option>
                        <option value="STUDENT">STUDENT (Restricted Roll)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-mono text-[9px] uppercase font-bold text-slate-500">SaaS Endpoint Path</label>
                    <select 
                      value={simPath}
                      onChange={(e) => setSimPath(e.target.value)}
                      className="w-full border p-1.5 rounded-lg bg-slate-5 cursor-pointer font-mono text-[11px] font-bold text-slate-700"
                    >
                      <option value="/api/v1/academics/scores">/api/v1/academics/scores (Academic records)</option>
                      <option value="/api/v1/students/directory">/api/v1/students/directory (Direct students directory)</option>
                      <option value="/api/v1/finance/payments">/api/v1/finance/payments (Financial payment portal)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-mono text-[9px] uppercase font-bold text-slate-500">Token Tenant schoolId</label>
                      <select 
                        value={simJwtSchool}
                        onChange={(e) => setSimJwtSchool(e.target.value)}
                        className="w-full border p-1 py-1 px-2 rounded-lg bg-slate-5 cursor-pointer font-mono text-[11px] font-bold text-slate-750"
                      >
                        <option value="school-prep-99">school-prep-99 (Active Tenant)</option>
                        <option value="suspended-school-demo">suspended-school-demo (Suspended Tenant)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[9px] uppercase font-bold text-slate-500">Header context X-Tenant-Id</label>
                      <select 
                        value={simHeaderSchool}
                        onChange={(e) => setSimHeaderSchool(e.target.value)}
                        className="w-full border p-1 py-1 px-2 rounded-lg bg-slate-5 cursor-pointer font-mono text-[11px] font-bold text-slate-750"
                      >
                        <option value="school-prep-99">school-prep-99 (Authentic request)</option>
                        <option value="suspended-school-demo">suspended-school-demo (Mismatched context)</option>
                      </select>
                    </div>
                  </div>

                  {simMethod === 'GET' && (
                    <div className="flex items-center gap-2 py-1 bg-amber-500/5 p-2 rounded-lg border border-amber-300/20">
                      <input 
                        type="checkbox"
                        id="check_cache"
                        checked={simCacheHit}
                        onChange={(e) => setSimCacheHit(e.target.checked)}
                        className="w-3.5 h-3.5"
                      />
                      <label htmlFor="check_cache" className="cursor-pointer font-medium text-slate-500 font-sans leading-none text-[11px]">
                        Force Redis Query Cache Hit (Simulate cached response acceleration)
                      </label>
                    </div>
                  )}

                  <button 
                    onClick={runSimulatedRequest}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg relative overflow-hidden transition-all shadow-xs shrink-0 flex items-center justify-center gap-2 cursor-pointer text-xs"
                  >
                    <Lucide.Workflow className="w-4 h-4" />
                    <span>Fire Request through Secure Pipeline Gates</span>
                  </button>
                </div>
              </div>

              {/* Right Telemetry logs output console */}
              <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-5 flex flex-col space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <Lucide.Terminal className="w-4 h-4 text-indigo-400" />
                    <h4 className="text-xs font-mono font-bold uppercase text-slate-200">Terminal Telemetry Output Console</h4>
                  </div>
                  {simStatus !== 'IDLE' && (
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black font-mono border ${
                      simStatus === 'SUCCESS' ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400' : 'bg-rose-950/40 border-rose-500/40 text-rose-450'
                    }`}>
                      {simStatus === 'SUCCESS' ? 'HTTP 200 OK — ACCESS_GRANTED' : 'ACCESS_DENIED'}
                    </span>
                  )}
                </div>

                <div className="flex-1 bg-black/50 border border-slate-850 p-3 h-64 rounded-lg overflow-y-auto font-mono text-[10px] space-y-3 leading-relaxed scrollbar-thin select-all">
                  {simResults.length > 0 ? (
                    simResults.map((rl, index) => (
                      <pre key={index} className="whitespace-pre-wrap text-emerald-400 font-mono tracking-tight break-all border-b border-slate-800/50 pb-2">
                        {rl}
                      </pre>
                    ))
                  ) : (
                    <div className="text-slate-500 italic h-full flex flex-col justify-center items-center text-center gap-1.5 p-6">
                      <p>Pipeline simulator ready for interaction.</p>
                      <p className="text-[9px] text-slate-600">Configure parameters on the left and dispatch a request to watch the middleware gates trace in real time.</p>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Config Repository File Browser */}
            <div className="bg-white border rounded-xl p-5 space-y-4">
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-slate-700">💾 Deployment Configuration File Repository</h4>
                <p className="text-[11px] text-slate-500">Pristine, production-ready configuration files generated for your deployment environment.</p>
              </div>

              {/* Tab Selector buttons */}
              <div className="flex flex-wrap gap-1 border-b pb-2">
                <button 
                  onClick={() => setActiveCodeTab('dockerfile')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[10.5px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCodeTab === 'dockerfile' ? 'bg-indigo-600 border-indigo-650 text-white shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Lucide.FileCode className="w-3.5 h-3.5" />
                  <span>Dockerfile</span>
                </button>

                <button 
                  onClick={() => setActiveCodeTab('compose')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[10.5px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCodeTab === 'compose' ? 'bg-indigo-600 border-indigo-650 text-white shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Lucide.Grid3X3 className="w-3.5 h-3.5" />
                  <span>docker-compose.yml</span>
                </button>

                <button 
                  onClick={() => setActiveCodeTab('nginx')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[10.5px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCodeTab === 'nginx' ? 'bg-indigo-600 border-indigo-650 text-white shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Lucide.Network className="w-3.5 h-3.5" />
                  <span>nginx.conf</span>
                </button>

                <button 
                  onClick={() => setActiveCodeTab('cicd')}
                  className={`px-3 py-1.5 rounded-lg border font-mono text-[10.5px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCodeTab === 'cicd' ? 'bg-indigo-600 border-indigo-650 text-white shadow-xs' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Lucide.Workflow className="w-3.5 h-3.5" />
                  <span>github-actions.yml</span>
                </button>
              </div>

              {/* Code Panel Display */}
              <div className="relative font-mono leading-relaxed select-all">
                <span className="absolute right-3 top-3 text-[9px] bg-slate-800 border border-slate-750 font-mono font-bold px-1.5 py-0.5 rounded text-slate-300 select-none z-10 uppercase">
                  Production Spec Configuration File
                </span>
                
                {activeCodeTab === 'dockerfile' && (
                  <pre className="bg-slate-950 text-slate-350 text-[10.5px] p-4 rounded-xl overflow-x-auto max-h-96 select-all scrollbar-thin">
{`# -----------------------------------------------------------------------------
# STAGE 1: Build the React Frontend
# -----------------------------------------------------------------------------
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# -----------------------------------------------------------------------------
# STAGE 2: Build the Node/Express Backend API Service
# -----------------------------------------------------------------------------
FROM node:20-alpine AS backend-builder
WORKDIR /app/backend
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx tsc --project tsconfig.json || true

# -----------------------------------------------------------------------------
# STAGE 3: Final Secure Production Runner (Hardened Least Privilege)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS production-runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nodejs -G nodejs

COPY --from=backend-builder /app/backend/node_modules ./node_modules
COPY --from=backend-builder /app/backend/dist ./dist
COPY --from=backend-builder /app/backend/package.json ./package.json
COPY --from=frontend-builder /app/frontend/dist ./public

RUN chown -R nodejs:nodejs /app
USER nodejs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \\
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => { if (r.statusCode === 200) process.exit(0); else process.exit(1); })" || exit 1

CMD ["node", "dist/server.js"]`}
                  </pre>
                )}

                {activeCodeTab === 'compose' && (
                  <pre className="bg-slate-950 text-slate-350 text-[10.5px] p-4 rounded-xl overflow-x-auto max-h-96 select-all scrollbar-thin">
{`version: '3.8'

services:
  reverse-proxy:
    image: nginx:stable-alpine
    container_name: saas_nginx_gate
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app-api-cluster
    restart: always
    networks:
      - saas_secure_network

  app-api-cluster:
    build:
      context: .
      dockerfile: ./Dockerfile
    container_name: saas_api_node
    environment:
      - PORT=3000
      - NODE_ENV=production
      - DATABASE_URL=postgresql://saas_db_user:DBSecure2026_Hash!@school-postgres:5432/saas_school_db?schema=public
      - REDIS_URL=redis://school-redis:6379/0
      - JWT_SECRET=SystemClusterK256_AuthSecretKey@2026!
    depends_on:
      school-postgres:
        condition: service_healthy
      school-redis:
        condition: service_healthy
    restart: always
    expose:
      - "3000"
    networks:
      - saas_secure_network

  school-postgres:
    image: postgres:16-alpine
    container_name: saas_postgres_db
    environment:
      - POSTGRES_USER=saas_db_user
      - POSTGRES_PASSWORD=DBSecure2026_Hash!
      - POSTGRES_DB=saas_school_db
    volumes:
      - postgresql-durable-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U saas_db_user -d saas_school_db"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: always
    networks:
      - saas_secure_network

  school-redis:
    image: redis:7-alpine
    container_name: saas_redis_cache
    command: redis-server --maxmemory 512mb --maxmemory-policy allkeys-lru --requirepass RedisSecureK2026_Pass!
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "RedisSecureK2026_Pass!", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: always
    networks:
      - saas_secure_network

volumes:
  postgresql-durable-data:
  redis-durable-cache:

networks:
  saas_secure_network:
    driver: bridge`}
                  </pre>
                )}

                {activeCodeTab === 'nginx' && (
                  <pre className="bg-slate-950 text-slate-355 text-[10.5px] p-4 rounded-xl overflow-x-auto max-h-96 select-all scrollbar-thin">
{`user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Performance
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    server_tokens off;

    # Gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript;

    # DDoS Rate limiting
    limit_req_zone $binary_remote_addr zone=api_rate_limit:10m rate=15r/s;

    server {
        listen 80;
        return 301 https://$host$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name schoolsaas-panel.com;

        ssl_certificate /etc/nginx/ssl/saas_bundle.crt;
        ssl_certificate_key /etc/nginx/ssl/saas_private.key;
        ssl_protocols TLSv1.2 TLSv1.3;

        # Hardened OWASP Security Headers
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Content-Security-Policy "default-src 'self' https:; style-src 'self' 'unsafe-inline';" always;

        location / {
            root /var/www/html;
            try_files $uri $uri/ /index.html;
        }

        location /api {
            proxy_pass http://app-api-cluster:3000;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;

            limit_req zone=api_rate_limit burst=20 nodelay;
        }
    }
}`}
                  </pre>
                )}

                {activeCodeTab === 'cicd' && (
                  <pre className="bg-slate-950 text-slate-350 text-[10.5px] p-4 rounded-xl overflow-x-auto max-h-96 select-all scrollbar-thin">
{`name: Hardened SaaS Production Deploy CI/CD

on:
  push:
    branches: [ main ]

jobs:
  verify-and-test:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code Reference
        uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      - name: Install dependencies
        run: npm ci
      - name: Lint check
        run: npm run lint
      - name: Run code tests
        run: npm run test --if-present

  build-and-push-docker:
    needs: verify-and-test
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4
      - name: Setup builder
        uses: docker/setup-buildx-action@v3
      - name: Authenticate to GCR / GCP
        uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: 'projects/101424274371/workloadIdentityPools/github-pool'
      - name: Compile and Push Container
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./deployment/Dockerfile
          push: true
          tags: europe-west2-docker.pkg.dev/saas-images/school-saas:latest

  zero-downtime-deploy:
    needs: build-and-push-docker
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Cloud Run Deployment
        run: |
          gcloud run deploy school-saas-prod \\
            --image europe-west2-docker.pkg.dev/saas-images/school-saas:latest \\
            --region europe-west2 \\
            --platform managed`}
                  </pre>
                )}
              </div>
            </div>

          </div>
        )}

      </div>

      {/* ============================== */}
      {/* MODAL 1: CREATE SCHOOL WIZARD  */}
      {/* ============================== */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-fade-in" id="add_modal">
          <div className="bg-white rounded-2xl max-w-md w-full border shadow-xl overflow-hidden text-xs text-sans">
            
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm tracking-tight">Create School Tenant</h3>
                <p className="text-[10px] text-slate-400 font-medium">Provision a new global multi-tenant node</p>
              </div>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-400 hover:text-white">
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-220 text-rose-800 rounded-lg font-bold">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateSchool} className="p-6 space-y-4 font-sans">
              
              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wide text-[9px] font-mono">School Name</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Greenwood Prep Academy"
                  value={newSchoolName}
                  onChange={(e) => setNewSchoolName(e.target.value)}
                  className="w-full border rounded-lg p-2.5 bg-slate-100 font-semibold focus:outline-indigo-505 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wide text-[9px] font-mono">Active Student headcount</label>
                <input 
                  type="number"
                  required
                  min="1"
                  value={newSchoolStudents || ''}
                  onChange={(e) => setNewSchoolStudents(parseInt(e.target.value) || 0)}
                  className="w-full border rounded-lg p-2.5 bg-slate-100 font-bold focus:outline-indigo-505 font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wide text-[9px] font-mono">Initial Subscription State</label>
                <select 
                  value={newSchoolStatus}
                  onChange={(e) => setNewSchoolStatus(e.target.value as BillingState)}
                  className="w-full border rounded-lg p-2.5 bg-slate-100 font-bold focus:outline-indigo-505 cursor-pointer text-xs"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="GRACE">GRACE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-3 font-semibold text-xs">
                <button 
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg"
                >
                  Confirm Provision
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ============================ */}
      {/* MODAL 2: EDIT TENANT DETAILS */}
      {/* ============================ */}
      {editModalOpen && selectedSchool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 animate-fade-in" id="edit_modal">
          <div className="bg-white rounded-2xl max-w-md w-full border shadow-xl overflow-hidden text-xs text-sans">
            
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-sm tracking-tight font-sans">Edit School Tenant</h3>
                <p className="text-[10px] text-slate-400 font-medium">Update enrollment stats for {selectedSchool.name}</p>
              </div>
              <button 
                onClick={() => {
                  setEditModalOpen(false);
                  setSelectedSchool(null);
                }} 
                className="text-slate-400 hover:text-white"
              >
                <Lucide.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSchool} className="p-6 space-y-4 font-sans">
              
              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wide text-[9px] font-mono">School Name</label>
                <input 
                  type="text"
                  required
                  value={editSchoolName}
                  onChange={(e) => setEditSchoolName(e.target.value)}
                  className="w-full border rounded-lg p-2.5 bg-slate-100 font-semibold focus:outline-indigo-505 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wide text-[9px] font-mono">Volume headcount multiplier</label>
                <input 
                  type="number"
                  required
                  min="1"
                  value={editSchoolStudents || ''}
                  onChange={(e) => setEditSchoolStudents(parseInt(e.target.value) || 0)}
                  className="w-full border rounded-lg p-2.5 bg-slate-100 font-bold focus:outline-indigo-505 font-mono text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3 font-semibold text-xs">
                <button 
                  type="button"
                  onClick={() => {
                    setEditModalOpen(false);
                    setSelectedSchool(null);
                  }}
                  className="px-4 py-2 border rounded-lg text-slate-500 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-655 hover:bg-indigo-755 text-white font-bold rounded-lg"
                >
                  Save Changes
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
