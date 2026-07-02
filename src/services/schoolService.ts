/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiInstance } from './api';

// --- Generic Standard Typings for Future Database Integration ---

export interface APIResponse<T> {
  data: T;
  meta?: {
    totalRecords: number;
    currentPage: number;
    totalPages: number;
  };
}

// Academics Resource Model
export interface ClassGroup {
  id: string;
  name: string;
  gradeLevel: string;
  section: string;
  mainTeacherId: string;
  studentCount: number;
}

// Financial Invoice Model
export interface Invoice {
  id: string;
  studentId: string;
  studentName: string;
  feeCategory: string;
  amount: number;
  status: 'paid' | 'unpaid' | 'partial';
  dueDate: string;
}

// People Directory Model
export interface StaffMember {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  payrollStatus: 'active' | 'leave' | 'terminated';
}

/**
 * 💡 Academic Service Handlers (Example of React Query queries + mutations)
 */
export const academicService = {
  // Fetch class groups for the school
  useClassGroups: (tenantId: string) => {
    return useQuery<ClassGroup[], Error>({
      queryKey: ['academics', 'classes', tenantId],
      queryFn: async () => {
        // In real execution, this targets: apiInstance.get(`/schools/${tenantId}/class-groups`)
        // To keep the app functional without crashing, we return mock resolved data after a brief delay:
        await new Promise((resolve) => setTimeout(resolve, 300));
        return [
          { id: 'c1', name: 'Grade 9-A', gradeLevel: '9', section: 'A', mainTeacherId: 'u-teacher-1', studentCount: 24 },
          { id: 'c2', name: 'Grade 10-B', gradeLevel: '10', section: 'B', mainTeacherId: 't2', studentCount: 18 },
          { id: 'c3', name: 'Grade 11', gradeLevel: '11', section: 'Core', mainTeacherId: 't3', studentCount: 30 },
        ];
      },
    });
  },

  // Mutates/Adds a class group to the timetable registry
  useCreateClassGroup: () => {
    const queryClient = useQueryClient();
    return useMutation<ClassGroup, Error, Omit<ClassGroup, 'id'>>({
      mutationFn: async (newClass) => {
        // Simulated endpoint trigger: const response = await apiInstance.post('/academics/classes', newClass);
        await new Promise((resolve) => setTimeout(resolve, 500));
        return {
          id: `c-${Math.random().toString(36).substr(2, 9)}`,
          ...newClass,
        };
      },
      onSuccess: () => {
        // Invalidate previous cache to reload newly added entries
        queryClient.invalidateQueries({ queryKey: ['academics', 'classes'] });
      },
    });
  },
};

/**
 * 💡 Finance Service Handlers
 */
export const financeService = {
  useInvoices: (tenantId: string, status?: string) => {
    return useQuery<Invoice[], Error>({
      queryKey: ['finance', 'invoices', tenantId, status],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const all: Invoice[] = [
          { id: 'inv1', studentId: 's1', studentName: 'Alex Mercer', feeCategory: 'Tuition Fee - Term 2', amount: 1500, status: 'paid', dueDate: '2026-06-15' },
          { id: 'inv2', studentId: 's2', studentName: 'Jane Foster', feeCategory: 'Tuition Fee - Term 2', amount: 1500, status: 'unpaid', dueDate: '2026-06-15' },
          { id: 'inv3', studentId: 's3', studentName: 'Billie Cobb', feeCategory: 'Transport Fee - Bus 4', amount: 350, status: 'partial', dueDate: '2026-06-10' },
        ];
        if (status) {
          return all.filter(i => i.status === status);
        }
        return all;
      },
    });
  },
};

/**
 * 💡 People Service Handlers
 */
export const peopleService = {
  useStaffList: (tenantId: string) => {
    return useQuery<StaffMember[], Error>({
      queryKey: ['people', 'staff', tenantId],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 350));
        return [
          { id: 'st1', name: 'Dr. Johnathan Edwards', role: 'Principal', email: 'principal@greenwood.edu', phone: '+1 555-0199', payrollStatus: 'active' },
          { id: 'st2', name: 'Mrs. Emily Watson', role: 'Vice Principal', email: 'emily@greenwood.edu', phone: '+1 555-0145', payrollStatus: 'active' },
          { id: 'st3', name: 'Mr. Mark Davis', role: 'Mathematics Lead', email: 'mark.davis@greenwood.edu', phone: '+1 555-0211', payrollStatus: 'active' },
        ];
      },
    });
  },
};
