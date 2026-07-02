/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ClassItem, TeacherAssignment } from '../types';
import { getPeopleState, savePeopleState } from './dbState';
import { usePlatform } from '../../../store';

export const classService = {
  /**
   * Fetches classes bound to an Academic Year context.
   */
  useClasses: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<ClassItem[], Error>({
      queryKey: ['people', 'classes', activeTenant.id, academicYearId],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);
        return state.classes.filter((c) => c.academicYearId === academicYearId);
      },
    });
  },

  /**
   * Spawns a physical or virtual classroom in the institutional structure.
   */
  useCreateClass: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassItem, Error, Omit<ClassItem, 'id' | 'name'>>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const state = await getPeopleState(activeTenant.id);

        const name = `${payload.className} ${payload.arm}`.trim();
        const newClass: ClassItem = {
          id: `cls-${Date.now()}`,
          name,
          ...payload,
        };

        state.classes.push(newClass);
        await savePeopleState(activeTenant.id, state);
        return newClass;
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'classes', activeTenant.id, variables.academicYearId] });
      },
    });
  },

  /**
   * Updates classroom setups (labels, arms, or appointing different main teachers).
   */
  useUpdateClass: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassItem, Error, ClassItem>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        payload.name = `${payload.className} ${payload.arm}`.trim();

        let updated: ClassItem | null = null;
        state.classes = state.classes.map((c) => {
          if (c.id === payload.id) {
            updated = { ...payload };
            return updated;
          }
          return c;
        });

        if (!updated) {
          throw new Error('Classroom node config does not exist in the ledger.');
        }

        await savePeopleState(activeTenant.id, state);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'classes', activeTenant.id, data.academicYearId] });
      },
    });
  },

  /**
   * Fetches teacher subject to classroom assignments under an academic year.
   */
  useAssignments: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<TeacherAssignment[], Error>({
      queryKey: ['people', 'assignments', activeTenant.id, academicYearId],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);
        return state.assignments.filter((asg) => asg.academicYearId === academicYearId);
      },
    });
  },

  useSubjects: () => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['people', 'subjects', activeTenant.id],
      queryFn: async () => {
         const state = await getPeopleState(activeTenant.id);
         return state.subjects || [];
      }
    });
  },

  useCreateSubject: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation({
       mutationFn: async (payload: {name: string}) => {
          const state = await getPeopleState(activeTenant.id);
          state.subjects = state.subjects || [];
          if(state.subjects.find(s => s.name.toLowerCase() === payload.name.toLowerCase())) {
             throw new Error("Subject already exists");
          }
          const newSub = { id: `subj-${Date.now()}`, name: payload.name };
          state.subjects.push(newSub);
          await savePeopleState(activeTenant.id, state);
          return newSub;
       },
       onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['people', 'subjects', activeTenant.id] });
       }
    });
  },

  /**
   * Sets up a subject map targeting Teacher → Subject → Class.
   */
  useCreateAssignment: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<TeacherAssignment, Error, Omit<TeacherAssignment, 'id'>>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const state = await getPeopleState(activeTenant.id);

        // Check if matching map already exists to prevent duplication conflicts
        const exists = state.assignments.some(
          (asg) =>
            asg.staffId === payload.staffId &&
            asg.classId === payload.classId &&
            asg.subject.toLowerCase() === payload.subject.toLowerCase() &&
            asg.academicYearId === payload.academicYearId
        );

        if (exists) {
          throw new Error('Conflicting Assignment: This educator is already mapping this specified topic to this classroom in this year.');
        }

        const newAssignment: TeacherAssignment = {
          id: `asg-${Date.now()}`,
          ...payload,
        };

        state.assignments.push(newAssignment);
        await savePeopleState(activeTenant.id, state);
        return newAssignment;
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'assignments', activeTenant.id, variables.academicYearId] });
      },
    });
  },

  /**
   * Erases subject assignments (clean unmapping / class updates).
   */
  useDeleteAssignment: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<string, Error, { id: string; academicYearId: string }>({
      mutationFn: async ({ id }) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        state.assignments = state.assignments.filter((asg) => asg.id !== id);
        await savePeopleState(activeTenant.id, state);
        return id;
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ['people', 'assignments', activeTenant.id, variables.academicYearId] });
      },
    });
  },
};
