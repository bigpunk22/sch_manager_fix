/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Parent } from '../types';
import { getPeopleState, savePeopleState } from './dbState';
import { usePlatform } from '../../../store';

const validateEmail = (email: string) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) {
    throw new Error('Invalid email format. Must follow standard user@domain.com pattern.');
  }
};

const validatePhone = (phone: string) => {
  const re = /^\+?[0-9\s\-]{7,15}$/;
  if (!re.test(phone)) {
    throw new Error('Invalid phone format. Must be a valid phone number (7 to 15 digits).');
  }
};

export const parentService = {
  /**
   * Fetches all registered parents.
   */
  useParents: () => {
    const { activeTenant } = usePlatform();
    return useQuery<Parent[], Error>({
      queryKey: ['people', 'parents', activeTenant.id],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);
        return state.parents.filter((p) => !p.deleted_at);
      },
    });
  },

  /**
   * Registers a legal guardian. Validation ensures linking to at least one student.
   */
  useCreateParent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Parent, Error, Omit<Parent, 'id'>>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const state = await getPeopleState(activeTenant.id);

        // Data Validation Checks
        validateEmail(payload.email);
        validatePhone(payload.phone);

        // Integrity Check: Avoid orphan parents
        if (!payload.studentIds || payload.studentIds.length === 0) {
          throw new Error('Database Rule Restriction: Legal guardians of students must have at least one registered student linked. No orphan cards allowed.');
        }

        const newParent: Parent = {
          id: `pnt-${Date.now()}`,
          ...payload,
        };

        state.parents.push(newParent);
        await savePeopleState(activeTenant.id, state);
        return newParent;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'parents', activeTenant.id] });
      },
    });
  },

  /**
   * Edits parent profiles, validates student linkage to maintain relational bounds.
   */
  useUpdateParent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Parent, Error, { id: string; name: string; email: string; phone: string; studentIds: string[] }>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const state = await getPeopleState(activeTenant.id);

        // Data Validation Checks
        validateEmail(payload.email);
        validatePhone(payload.phone);

        if (!payload.studentIds || payload.studentIds.length === 0) {
          throw new Error('Integrity Check Failed: Guardians must be linked to at least one valid enrolled student. No orphan parent entries permitted.');
        }

        let updated: Parent | null = null;
        state.parents = state.parents.map((p) => {
          if (p.id === payload.id) {
            updated = { ...payload };
            return updated;
          }
          return p;
        });

        if (!updated) {
          throw new Error('Parent registry node not found.');
        }

        await savePeopleState(activeTenant.id, state);
        return updated;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'parents', activeTenant.id] });
      },
    });
  },

  /**
   * Loads simulated parent portal information (linked students, invoices, and reports)
   * under specified academic year anchor to enable parent oversight.
   */
  useParentPortalData: (parentId: string, academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['people', 'parents', 'portal', activeTenant.id, parentId, academicYearId],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 450));
        const state = await getPeopleState(activeTenant.id);
        
        const parent = state.parents.find((p) => p.id === parentId);
        if (!parent) throw new Error('Parent profile does not exist.');

        // Filter linked student nodes active in this year
        const linkedStudents = state.students.filter(
          (s) => parent.studentIds.includes(s.id) && s.academicYearId === academicYearId
        );

        // Map class details
        const pupilsWithClasses = linkedStudents.map((stud) => {
          const room = state.classes.find((c) => c.id === stud.classId);
          return {
            ...stud,
            className: room ? room.name : 'Unassigned Class',
          };
        });

        // Seed some sample financial invoices for these pupils
        const invoices = linkedStudents.map((stud) => ({
          id: `fee-${stud.id}-${academicYearId}`,
          studentName: stud.name,
          category: 'Compromised Term Invoice (Tuition, IT, and Resource Access)',
          amount: 1450.0,
          currency: 'USD',
          status: stud.id === 's-1' ? 'paid' : stud.id === 's-2' ? 'unpaid' : 'partial',
          dueDate: '2026-06-30',
        }));

        // Seed some academic results metrics to fulfill "view results"
        const academicGrades = linkedStudents.map((stud) => ({
          studentId: stud.id,
          studentName: stud.name,
          subjects: [
            { name: 'Mathematics', score: stud.id === 's-1' ? 92 : 78, grade: stud.id === 's-1' ? 'A' : 'B', GPA: 4.0 },
            { name: 'English Language', score: stud.id === 's-1' ? 88 : 84, grade: stud.id === 's-1' ? 'B' : 'B', GPA: 3.0 },
            { name: 'General Science', score: stud.id === 's-1' ? 95 : 68, grade: stud.id === 's-1' ? 'A' : 'D', GPA: 1.0 },
          ],
        }));

        return {
          parent,
          pupils: pupilsWithClasses,
          invoices,
          grades: academicGrades,
        };
      },
      enabled: !!parentId,
    });
  },

  /**
   * Soft deletes a parent/guardian record from the registry.
   */
  useDeleteParent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Parent, Error, string>({
      mutationFn: async (id) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        let deleted: Parent | null = null;
        state.parents = state.parents.map((p) => {
          if (p.id === id) {
            deleted = { ...p, deleted_at: new Date().toISOString() };
            return deleted;
          }
          return p;
        });

        if (!deleted) {
          throw new Error('Parent registry node not found.');
        }

        await savePeopleState(activeTenant.id, state);
        return deleted;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'parents', activeTenant.id] });
      },
    });
  },
};
