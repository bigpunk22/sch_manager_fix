/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Student, StudentStatus } from '../types';
import { getPeopleState, savePeopleState } from './dbState';
import { usePlatform } from '../../../store';
import { AuditApiService } from '../../../features/audit/api/auditService';
import { AuditAction } from '../../../features/audit/types';

export const studentService = {
  /**
   * Fetches students filtered by academic year.
   */
  useStudents: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<Student[], Error>({
      queryKey: ['people', 'students', activeTenant.id, academicYearId],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);
        return state.students.filter((s) => s.academicYearId === academicYearId && !s.deleted_at);
      },
    });
  },

  /**
   * Inserts a student and assigns them to the specified academic year and class.
   */
  useCreateStudent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Student, Error, Omit<Student, 'id' | 'admissionNumber' | 'createdAt'>>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const state = await getPeopleState(activeTenant.id);

        // Check if there are existing students in this academic year to construct a readable enrollment code.
        const yearStudents = state.students.filter((s) => s.academicYearId === payload.academicYearId);
        const seq = String(yearStudents.length + 1).padStart(4, '0');
        const yearClean = payload.academicYearId.replace('ay-', '');
        const admissionNumber = `ADM-${yearClean}-${seq}`;

        const newStudent: Student = {
          id: `stdu-${Date.now()}`,
          admissionNumber,
          createdAt: new Date().toISOString(),
          ...payload,
        };

        state.students.push(newStudent);
        await savePeopleState(activeTenant.id, state);
        return newStudent;
      },
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'students', activeTenant.id, variables.academicYearId] });
        AuditApiService.logAction({
          action: AuditAction.STUDENT_CREATED,
          entityName: 'students',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  /**
   * Updates student details, including assigning them to a class.
   */
  useUpdateStudent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Student, Error, { id: string; updates: Partial<Omit<Student, 'id' | 'admissionNumber' | 'createdAt'>> }>({
      mutationFn: async ({ id, updates }) => {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const state = await getPeopleState(activeTenant.id);

        let updated: Student | null = null;
        state.students = state.students.map((s) => {
          if (s.id === id) {
            updated = { ...s, ...updates };
            return updated;
          }
          return s;
        });

        if (!updated) {
          throw new Error('Student record was not found in the administrative ledger.');
        }

        await savePeopleState(activeTenant.id, state);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'students', activeTenant.id, data.academicYearId] });
        AuditApiService.logAction({
          action: AuditAction.STUDENT_UPDATED,
          entityName: 'students',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  /**
   * Promotes multiple students to a new academic year and assigns them to a classroom.
   */
  usePromoteStudents: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<
      Student[],
      Error,
      { studentIds: string[]; targetYearId: string; targetClassId: string }
    >({
      mutationFn: async ({ studentIds, targetYearId, targetClassId }) => {
        await new Promise((resolve) => setTimeout(resolve, 550));
        const state = await getPeopleState(activeTenant.id);
        const promotedStudents: Student[] = [];

        for (const sId of studentIds) {
          const original = state.students.find((s) => s.id === sId);
          if (original) {
            // Check if there is already a record of this student in the target academic year (to avoid duplicates)
            const targetRecordExists = state.students.some(
              (s) => s.name === original.name && s.academicYearId === targetYearId
            );

            if (!targetRecordExists) {
              const yearClean = targetYearId.replace('ay-', '');
              const seq = String(state.students.filter((s) => s.academicYearId === targetYearId).length + 1).padStart(4, '0');
              const admissionNumber = `ADM-${yearClean}-${seq}`;

              const copy: Student = {
                ...original,
                id: `stdu-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                admissionNumber,
                academicYearId: targetYearId,
                classId: targetClassId,
                status: 'active', // reset to active in the new term
                createdAt: new Date().toISOString(),
              };

              state.students.push(copy);
              promotedStudents.push(copy);
            }
          }
        }

        await savePeopleState(activeTenant.id, state);
        return promotedStudents;
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'students', activeTenant.id] });
      },
    });
  },

  /**
   * Deactivates/updates the state status of a student (does not remove history nodes).
   */
  useDeactivateStudent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Student, Error, { id: string; status: StudentStatus }>({
      mutationFn: async ({ id, status }) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        let updated: Student | null = null;
        state.students = state.students.map((s) => {
          if (s.id === id) {
            updated = { ...s, status };
            return updated;
          }
          return s;
        });

        if (!updated) {
          throw new Error('Student record was not found in the active context.');
        }

        await savePeopleState(activeTenant.id, state);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'students', activeTenant.id, data.academicYearId] });
      },
    });
  },

  /**
   * Soft deletes a student record from the system registry.
   */
  useDeleteStudent: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Student, Error, string>({
      mutationFn: async (id) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        let deleted: Student | null = null;
        state.students = state.students.map((s) => {
          if (s.id === id) {
            deleted = { ...s, deleted_at: new Date().toISOString() };
            return deleted;
          }
          return s;
        });

        if (!deleted) {
          throw new Error('Student record was not found in the active context.');
        }

        await savePeopleState(activeTenant.id, state);
        return deleted;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'students', activeTenant.id, data.academicYearId] });
        AuditApiService.logAction({
          action: AuditAction.STUDENT_DELETED,
          entityName: 'students',
          entityId: data.id,
          oldValue: data,
        });
      },
    });
  },
};
