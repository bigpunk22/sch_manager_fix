/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { School, Invoice, BillingState, AuditLog } from '../types';
export type { AuditLog };
import { auditService } from './auditService';
import { billingService } from './billingService';
import { eventService } from './eventService';
import { paymentInstructionService } from './paymentInstructionService';

export const superAdminService = {
  /**
   * Reset local storage stores to baseline configurations
   */
  resetServiceStore: () => {
    billingService.saveSchools([]);
    billingService.saveInvoices([]);
    auditService.devCleanseAuditStore();
    eventService.clearEventsFeed();
    paymentInstructionService.resetInstructions();
    
    // Trigger baseline rebuild
    const schools = billingService.getSchools();
    const invoices = billingService.getInvoices();
    const logs = auditService.getLogs();
    const insts = paymentInstructionService.getAllInstructions();
    const events = eventService.getEventsFeed();
    
    console.log('[SaaS Admin Control Plane] Purged states sandbox and seeded fresh registers.', {
      schoolsCount: schools.length,
      invoicesCount: invoices.length,
      logsCount: logs.length,
      instructionsCount: insts.length,
      eventsCount: events.length
    });
  },

  /**
   * Delegators for keeping backward compatibility in context hook setups
   */
  getSchools: (): School[] => {
    return billingService.getSchools();
  },

  saveSchools: (schools: School[]) => {
    billingService.saveSchools(schools);
  },

  getInvoices: (): Invoice[] => {
    return billingService.getInvoices();
  },

  saveInvoices: (invoices: Invoice[]) => {
    billingService.saveInvoices(invoices);
  },

  /**
   * Map modern Audit logs back to original simplified logger form for backward compatibility
   */
  getAuditLogs: (): any[] => {
    const logs = auditService.getLogs();
    return logs.map(l => ({
      id: l.id,
      timestamp: l.timestamp,
      action: l.action,
      schoolId: l.targetType === 'school' ? l.targetId : undefined,
      details: l.details
    }));
  },

  /**
   * Manual append log helper
   */
  addAuditLog: (action: string, schoolId: string | undefined, details: string) => {
    auditService.createLog({
      actorType: 'super_admin',
      actorId: 'sa-core',
      action,
      targetType: 'school',
      targetId: schoolId || 'cluster-root',
      details,
      timestamp: new Date().toISOString()
    });
  },

  /**
   * Safe registration wizard for new schools
   */
  createSchool: async (school: Omit<School, 'id' | 'code'>): Promise<School> => {
    const list = billingService.getSchools();
    const id = `t-${school.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    
    if (list.some(s => s.id === id)) {
      throw new Error(`School identifier "${id}" is already registered on this SaaS plane.`);
    }

    // Generate a beautiful, authentic 5-character unique alphanumeric school code
    // (Combining letters from school name and digits to ensure it contains both characters and numbers)
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const digits = '0123456789';
    
    const cleanName = school.name.toUpperCase().replace(/[^A-Z]/g, '');
    const consonants = cleanName.replace(/[AEIOU]/g, '');
    const prefixLetters = (consonants.length >= 3 ? consonants : cleanName).slice(0, 3);
    
    let letterPart = prefixLetters;
    while (letterPart.length < 3) {
      letterPart += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    
    let digitPart = '';
    while (digitPart.length < 2) {
      digitPart += digits.charAt(Math.floor(Math.random() * digits.length));
    }
    
    let code = `${letterPart}${digitPart}`;

    let attempts = 0;
    while (list.some(s => s.code === code) && attempts < 50) {
      code = '';
      // Truly random alphanumeric fallbacks
      for (let i = 0; i < 3; i++) {
        code += letters.charAt(Math.floor(Math.random() * letters.length));
      }
      for (let i = 0; i < 2; i++) {
        code += digits.charAt(Math.floor(Math.random() * digits.length));
      }
      attempts++;
    }

    const newSchool: School = {
      id,
      code,
      name: school.name,
      status: school.status || 'ACTIVE',
      studentCount: school.studentCount || 0,
      logoUrl: school.logoUrl,
      lastPaymentDate: undefined,
    };
    
    list.push(newSchool);
    billingService.saveSchools(list);
    
    // Dispatch event
    await eventService.dispatchEvent('TENANT_CREATED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'school',
      targetId: id,
      details: `Registered school tenant node: ${school.name} (${code}) containing ${school.studentCount} students.`,
      metadata: { name: school.name, code, headCount: school.studentCount }
    });

    return newSchool;
  },

  /**
   * Modify parameters of a school tenant node
   */
  editSchoolDetails: async (id: string, updates: Partial<School>): Promise<School> => {
    const list = billingService.getSchools();
    const idx = list.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('Tenant school not found in SaaS index.');

    const updated = { ...list[idx], ...updates };
    list[idx] = updated;
    billingService.saveSchools(list);

    await eventService.dispatchEvent('TENANT_EDITED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'school',
      targetId: id,
      details: `Modified school tenant ${id}: ${JSON.stringify(updates)} fields changed.`,
      metadata: updates
    });

    return updated;
  },

  /**
   * Update school state
   */
  updateSchoolStatus: async (id: string, status: School['status']): Promise<School> => {
    const list = billingService.getSchools();
    const idx = list.findIndex(s => s.id === id);
    if (idx === -1) throw new Error('School not found.');

    const previousStatus = list[idx].status;
    list[idx].status = status;
    billingService.saveSchools(list);

    let eventName: any = 'SUPER_ADMIN_OVERRIDE';
    if (status === 'ACTIVE') eventName = 'SCHOOL_REACTIVATED';
    if (status === 'SUSPENDED') eventName = 'SCHOOL_SUSPENDED';
    if (status === 'GRACE') eventName = 'GRACE_STARTED';

    await eventService.dispatchEvent(eventName, {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'school',
      targetId: id,
      details: `Super admin overrides school status from ${previousStatus} to ${status}.`,
      metadata: { previousStatus, nextStatus: status }
    });

    return list[idx];
  },

  /**
   * Generate Invoice wrapped delegate
   */
  generateInvoice: async (schoolId: string, students: number, pricePerStudent: number, period: string): Promise<Invoice> => {
    return billingService.generateInvoice(schoolId, students, pricePerStudent, period, 'GENERATED');
  },

  /**
   * Register manual payment receipts
   */
  confirmPayment: async (invoiceId: string): Promise<Invoice> => {
    return billingService.confirmPayment(invoiceId, 'sa-core', 'super_admin');
  },

  /**
   * Simple status toggles
   */
  toggleInvoiceStatus: async (invoiceId: string, status: Invoice['status']): Promise<Invoice> => {
    return billingService.updateInvoiceStatus(invoiceId, status);
  },

  /**
   * Helper force routines
   */
  forceActivateSchool: async (schoolId: string): Promise<School> => {
    return superAdminService.updateSchoolStatus(schoolId, 'ACTIVE');
  },

  forceSuspendSchool: async (schoolId: string): Promise<School> => {
    return superAdminService.updateSchoolStatus(schoolId, 'SUSPENDED');
  },

  resetBillingCycle: async (schoolId: string): Promise<void> => {
    const list = billingService.getInvoices();
    const filtered = list.filter(i => !(i.schoolId === schoolId && i.status === 'PENDING'));
    billingService.saveInvoices(filtered);

    await eventService.dispatchEvent('SUPER_ADMIN_OVERRIDE', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'school',
      targetId: schoolId,
      details: `Super admin cleared active pending invoices to reset the billing cycle.`,
      metadata: { schoolId }
    });
  },

  unlockAccessManually: async (schoolId: string): Promise<School> => {
    const schools = billingService.getSchools();
    const idx = schools.findIndex(s => s.id === schoolId);
    if (idx === -1) throw new Error('School not found.');

    schools[idx].status = 'ACTIVE';
    billingService.saveSchools(schools);

    await eventService.dispatchEvent('SCHOOL_REACTIVATED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'school',
      targetId: schoolId,
      details: `Super admin manually bypassed payment constraints and forced school ACTIVE status.`,
      metadata: { schoolId }
    });

    return schools[idx];
  },

  getPlatformStats: () => {
    const schools = billingService.getSchools();
    const invoices = billingService.getInvoices();

    const totalSchools = schools.length;
    const activeSchools = schools.filter(s => s.status === 'ACTIVE').length;
    const graceSchools = schools.filter(s => s.status === 'GRACE').length;
    const suspendedSchools = schools.filter(s => s.status === 'SUSPENDED').length;
    const overdueSchools = schools.filter(s => s.status === 'OVERDUE').length;

    const totalStudents = schools.reduce((acc, s) => acc + s.studentCount, 0);
    const unpaidInvoices = invoices.filter(i => i.status !== 'PAID').length;
    
    const totalRevenue = invoices
      .filter(i => i.status === 'PAID')
      .reduce((acc, i) => acc + i.totalAmount, 0);

    return {
      totalSchools,
      activeSchools,
      graceSchools,
      suspendedSchools,
      overdueSchools,
      totalStudents,
      unpaidInvoices,
      totalRevenue,
    };
  }
};
