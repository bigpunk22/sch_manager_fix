/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';
import { WizardData } from '../OnboardingWizard';

const DRAFT_STORAGE_KEY = 'edusaas_onboarding_draft';

/**
 * Service layer to handle all onboarding transactions, persistence drafts,
 * database mapping/hydration, and complete environment state resets.
 */
export const onboardingService = {
  /**
   * Loads the current onboarding wizard draft state from local storage.
   */
  getDraft: (): WizardData | null => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (err) {
      console.error("Failed to parse onboarding draft:", err);
    }
    return null;
  },

  /**
   * Saves the onboarding wizard draft state into local storage.
   */
  saveDraft: (data: WizardData): void => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error("Failed to save onboarding draft:", err);
    }
  },

  /**
   * Clears the current onboarding wizard draft state.
   */
  clearDraft: (): void => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  },

  /**
   * Auto-seeds mock staff data for Step 5 if none are registered,
   * to guarantee a valid system matrix for subsequent steps.
   */
  getSeededStaff: (): WizardData['staff'] => {
    return [
      { id: 'st-seed-1', name: 'Sarah Jenkins', role: 'Teacher' },
      { id: 'st-seed-2', name: 'David Miller', role: 'Teacher' },
      { id: 'st-seed-3', name: 'James Wilson', role: 'Admin' },
      { id: 'st-seed-4', name: 'Elena Rostova', role: 'Principal' }
    ];
  },

  /**
   * Auto-seeds mock assignments for Step 7 correlating staff, classrooms, and subjects.
   */
  getSeededAssignments: (
    classrooms: WizardData['classrooms'],
    staff: WizardData['staff'],
    subjects: WizardData['subjects']
  ): WizardData['assignments'] => {
    if (!classrooms || classrooms.length === 0) return [];
    
    // Fallback to seeded staff if empty
    const availableStaff = staff && staff.length > 0 ? staff : onboardingService.getSeededStaff();
    const educators = availableStaff.filter(s => s.role.toLowerCase() === 'teacher');
    if (educators.length === 0) return [];

    // Fallback to standard subjects if subjects array is empty
    const activeSubjects = subjects && subjects.length > 0 
      ? subjects 
      : [
          { id: 'sbj-seed-1', name: 'Mathematics' },
          { id: 'sbj-seed-2', name: 'English Language' }
        ];

    const seeded: WizardData['assignments'] = [];
    
    classrooms.forEach((cls, clsIdx) => {
      activeSubjects.forEach((sub, subIdx) => {
        // alternate teachers matches based on subject index
        const assignedTeacher = educators[subIdx % educators.length];
        if (assignedTeacher) {
          seeded.push({
            id: `asg-seed-${cls.id}-${sub.id}-${clsIdx}`,
            teacherId: assignedTeacher.id,
            classId: cls.id,
            subject: sub.name
          });
        }
      });
    });

    return seeded;
  },

  /**
   * Hydrates the entire system database states (setup context, people registries, financial sheets).
   */
  commitOnboarding: async (
    tenantId: string,
    wizardData: WizardData,
    activeTenantName: string
  ): Promise<void> => {
    const { getPeopleState, savePeopleState } = await import('../../people/services/dbState');
    const { getFinanceState, saveFinanceState } = await import('../../finance/services/dbState');

    const setupKey = 'edusaas_school_setup_state_' + tenantId;
    const academicYearId = `ay-${Date.now()}`;

    // Ensure step 5 staff is populated if skipped
    let finalStaff = [...wizardData.staff];
    if (finalStaff.length === 0) {
      finalStaff = onboardingService.getSeededStaff();
    }

    // Ensure step 7 assignments are populated if skipped
    let finalAssignments = [...wizardData.assignments];
    if (finalAssignments.length === 0 && wizardData.classrooms.length > 0) {
      finalAssignments = onboardingService.getSeededAssignments(
        wizardData.classrooms,
        finalStaff,
        wizardData.subjects
      );
    }

    // Ensure subjects exists
    let finalSubjects = [...wizardData.subjects];
    if (finalSubjects.length === 0) {
      finalSubjects = [
        { id: 'sbj-seed-1', name: 'Mathematics' },
        { id: 'sbj-seed-2', name: 'English Language' }
      ];
    }

    // Build Academic Periods (Terms) from step 2
    const mappedPeriods = wizardData.calendar.terms.map((term, index) => ({
      id: `p-${Date.now()}-${index}`,
      academicYearId,
      name: term.name || `Term ${index + 1}`,
      startDate: term.start || wizardData.calendar.start || '2024-09-01',
      endDate: term.end || wizardData.calendar.end || '2025-06-15',
      sortOrder: index + 1
    }));

    // Build Assessment Components from step 3
    const mappedAssessments = wizardData.grading.components.map((comp, index) => ({
      id: `ac-${Date.now()}-${index}`,
      academicYearId,
      name: comp.name || `Component ${index + 1}`,
      weight: comp.weight || 0
    }));

    // GPA Scale Mapper helper
    const gpaPointForGrade = (g: string) => {
      switch (g.toUpperCase()) {
        case 'A': return 4.0;
        case 'B': return 3.0;
        case 'C': return 2.0;
        case 'D': return 1.0;
        default: return 0.0;
      }
    };

    // Build Grading System configurations from step 3
    const mappedGradings = [
      {
        academicYearId,
        mode: 'percentage' as any,
        thresholds: wizardData.grading.thresholds.map((t, index) => ({
          id: `gt-${Date.now()}-${index}`,
          grade: t.grade || 'A',
          minPercent: t.min || 0,
          maxPercent: t.max || 100,
          gpaPoint: gpaPointForGrade(t.grade)
        }))
      }
    ];

    // Helper to map and normalize any input strings to standard IdentityConfig fields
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

    // 1. Set up School Setup states (School Identity, Calendar, Grading, Assessments)
    const setupState = {
      identity: {
        name: wizardData.identity.name || activeTenantName || 'Greenwood International School',
        logoUrl: '',
        country: mapCountry(wizardData.identity.country),
        currency: mapCurrency(wizardData.identity.currency),
        timezone: mapTimezone(wizardData.identity.timezone),
        schoolType: wizardData.identity.schoolType || 'k12',
      },
      academicYears: [
        {
          id: academicYearId,
          name: wizardData.calendar.yearName || 'Academic Year 2024-2025',
          startDate: wizardData.calendar.start || '2024-09-01',
          endDate: wizardData.calendar.end || '2025-06-15',
          status: 'active' as any,
        }
      ],
      periods: mappedPeriods,
      assessments: mappedAssessments,
      gradings: mappedGradings,
    };
    
    localStorage.setItem(setupKey, JSON.stringify(setupState));

    // 2. Build and populate People Management Module State (Classes, Staff, Students, Parents, Assignments, Subjects)
    const peopleState = await getPeopleState(tenantId);

    peopleState.classes = [];
    peopleState.staff = [];
    peopleState.students = [];
    peopleState.parents = [];
    peopleState.assignments = [];
    peopleState.subjects = [];
    
    // Classrooms Mapping with Main Teacher (from assignments if match)
    const newClasses = wizardData.classrooms.map(c => {
      const classAsg = finalAssignments.find(asg => asg.classId === c.id);
      return {
        id: c.id,
        className: c.name,
        arm: '',
        name: c.name,
        academicYearId,
        mainTeacherId: classAsg ? classAsg.teacherId : ''
      };
    });
    peopleState.classes.push(...newClasses);

    // Staff Mapping
    const newStaff = finalStaff.map(s => ({
      id: s.id,
      name: s.name,
      email: `${s.name.replace(/\s+/g, '.').toLowerCase()}@school.edu`,
      phone: '',
      role: (s.role.toLowerCase() === 'teacher' ? 'teacher' : s.role.toLowerCase() === 'admin' ? 'admin_secretary' : 'school_admin') as any,
      payrollStatus: 'active' as any
    }));
    peopleState.staff.push(...newStaff);

    // Student Enrollment Mapping
    const newStudents = wizardData.students.map((s, idx) => ({
      id: s.id,
      name: s.name,
      admissionNumber: `ADM-${new Date().getFullYear()}-${String(idx + 1).padStart(3, '0')}`,
      gender: 'other' as any,
      dob: '2015-01-01',
      classId: s.classId,
      academicYearId,
      status: 'active' as any,
      createdAt: new Date().toISOString()
    }));
    peopleState.students.push(...newStudents);

    // Parent linkage mapping to avoid orphaned students and hydrate Parent Directories
    const newParents: any[] = [];
    wizardData.students.forEach(s => {
       if (s.parentName && s.parentName.trim()) {
          const pName = s.parentName.trim();
          let existing = newParents.find(p => p.name.toLowerCase() === pName.toLowerCase());
          if (existing) {
             existing.studentIds.push(s.id);
          } else {
             newParents.push({
                id: `prn-${Math.floor(Math.random() * 100000)}`,
                name: pName,
                email: `${pName.replace(/\s+/g, '.').toLowerCase()}@example.com`,
                phone: '+1 555-0199',
                studentIds: [s.id]
             });
          }
       }
    });
    peopleState.parents.push(...newParents);

    // Assignments Map
    const newAssignments = finalAssignments.map(a => ({
      id: a.id,
      staffId: a.teacherId,
      subject: a.subject,
      classId: a.classId,
      academicYearId
    }));
    peopleState.assignments.push(...newAssignments);

    // Subjects Check Map
    finalSubjects.forEach(s => {
      if (!peopleState.subjects.find(sub => sub.name.toLowerCase() === s.name.toLowerCase())) {
        peopleState.subjects.push({ id: s.id, name: s.name });
      }
    });

    await savePeopleState(tenantId, peopleState);

    // 3. Build and populate Financial Ledgers (Fees and real-time Invoices hydration)
    const financeState = await getFinanceState(tenantId);
    
    financeState.fees = [];
    financeState.invoices = [];
    financeState.payments = [];
    financeState.receipts = [];
    financeState.studentTransports = [];

    wizardData.fees.forEach(fee => {
      financeState.fees.push({
        id: fee.id,
        schoolId: tenantId,
        name: fee.name,
        category: 'tuition',
        amount: fee.amount,
        academicYearId,
        isMandatory: true,
        description: `Onboarding initialized fee: ${fee.frequency}`
      });

      // Hydrate invoices for billing dashboards immediately matching the newly enrolled students
      newStudents.forEach((st, idx) => {
        const invId = `inv-${Math.floor(Math.random() * 100000)}`;
        financeState.invoices.push({
          id: invId,
          schoolId: tenantId,
          invoiceNumber: `INV-${new Date().getFullYear()}-${String(idx + 1).padStart(4, '0')}`,
          studentId: st.id,
          classId: st.classId,
          academicYearId,
          items: [
            {
              feeItemId: fee.id,
              name: fee.name,
              amount: fee.amount
            }
          ],
          totalAmount: fee.amount,
          discountAmount: 0,
          netAmount: fee.amount,
          amountPaid: 0,
          status: 'pending' as any,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        });
      });
    });

    await saveFinanceState(tenantId, financeState);
    onboardingService.clearDraft();
  },

  /**
   * Helper to detect country, timezone and currency based on user environment
   */
  detectInitialIdentity: (tenantName?: string): { name: string; schoolType: string; country: string; timezone: string; currency: string } => {
    const timezoneRaw = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
    const nameLower = (tenantName || '').toLowerCase();
    
    // Normalize country, timezone, and currency to EXACT strings used in IdentityConfig
    let country = 'United States';
    let currency = 'USD ($)';
    let timezone = 'America/New_York (EST)';
    
    const tzLower = timezoneRaw.toLowerCase();
    const isGhana = tzLower.includes('accra') || tzLower.includes('ghana') || tzLower.includes('gmt') || tzLower.includes('utc') || nameLower.includes('accra') || nameLower.includes('ghana');
    const isUK = tzLower.includes('london') || tzLower.includes('dublin') || tzLower.includes('gb') || nameLower.includes('london') || nameLower.includes('uk') || nameLower.includes('kingdom');
    const isNG = tzLower.includes('lagos') || tzLower.includes('nigeria') || tzLower.includes('abuja') || nameLower.includes('lagos') || nameLower.includes('nigeria') || nameLower.includes('abuja');
    const isAU = tzLower.includes('sydney') || tzLower.includes('melbourne') || tzLower.includes('australia') || nameLower.includes('sydney') || nameLower.includes('australia');
    const isCA = tzLower.includes('toronto') || tzLower.includes('vancouver') || tzLower.includes('canada') || nameLower.includes('toronto') || nameLower.includes('canada');
    const isEU = tzLower.includes('paris') || tzLower.includes('berlin') || tzLower.includes('frankfurt') || tzLower.includes('germany') || tzLower.includes('saas virtual') || tzLower.includes('munich') || tzLower.includes('rome') || tzLower.includes('italy') || tzLower.includes('madrid') || tzLower.includes('spain') || tzLower.includes('europe/') || nameLower.includes('paris') || nameLower.includes('europe') || nameLower.includes('germany') || nameLower.includes('france');

    if (isGhana) {
      country = 'Ghana';
      currency = 'GHS (₵)';
      timezone = 'Africa/Accra (GMT)';
    } else if (isUK) {
      country = 'United Kingdom';
      currency = 'GBP (£)';
      timezone = 'Europe/London (GMT/BST)';
    } else if (isNG) {
      country = 'Nigeria';
      currency = 'NGN (₦)';
      timezone = 'Africa/Lagos (WAT)';
    } else if (isAU) {
      country = 'Australia';
      currency = 'AUD ($)';
      timezone = 'Australia/Sydney (AEST)';
    } else if (isCA) {
      country = 'Canada';
      currency = 'CAD ($)';
      timezone = 'America/Toronto (EST/DST)';
    } else if (isEU) {
      country = 'SaaS Virtual Zone';
      currency = 'EUR (€)';
      timezone = 'Europe/Paris (CET)';
    }

    return {
      name: tenantName || '',
      schoolType: 'k12',
      country,
      timezone,
      currency
    };
  },

  /**
   * Selective database purge of server-side data-stores and Client LocalStorages
   * matching only the active tenant. Preserves global tables (schools list, user profiles).
   */
  resetSystemData: async (tenantId: string): Promise<void> => {
    // Clear known client onboarding drafts
    onboardingService.clearDraft();

    // Specific keys for this tenant to wipe
    const keysToWipe = [
      'edusaas_school_setup_state_' + tenantId,
      `sms_tenant_${tenantId}_isOnboarded`,
      `sms_tenant_${tenantId}_onboardingStep`,
    ];

    keysToWipe.forEach(key => localStorage.removeItem(key));

    // Reset onboarding step and status for the school
    localStorage.setItem(`sms_tenant_${tenantId}_isOnboarded`, 'false');
    localStorage.setItem(`sms_tenant_${tenantId}_onboardingStep`, '1');

    // Selective loop to clear only tenant-specific keys, preserving global lists/user state
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key) {
        // Delete any tenant-specific keys (like people or finance states of this tenant if stored)
        if (key.includes(`_${tenantId}`) || key.endsWith(`_${tenantId}`) || key.endsWith(tenantId)) {
          localStorage.removeItem(key);
        }
      }
    }

    try {
      // Trigger tenant-specific backend store wipeout API call
      await axios.post('/api/system/reset/' + tenantId);
    } catch (err) {
      console.error("Backend database route failed to respond:", err);
    }
  }
};
