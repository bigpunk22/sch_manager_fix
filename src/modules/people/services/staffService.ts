/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Staff, StaffRole } from '../types';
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

export const staffService = {
  /**
   * Fetches the roster of staff nodes.
   */
  useStaff: () => {
    const { activeTenant } = usePlatform();
    return useQuery<Staff[], Error>({
      queryKey: ['people', 'staff', activeTenant.id],
      queryFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);
        return state.staff.filter((s) => !s.deleted_at);
      },
    });
  },

  /**
   * Registers a new staff member into the system matrix.
   */
  useCreateStaff: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Staff, Error, Omit<Staff, 'id'>>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const state = await getPeopleState(activeTenant.id);

        // Validation Checks
        validateEmail(payload.email);
        validatePhone(payload.phone);

        const newStaff: Staff = {
          id: `st-${Date.now()}`,
          ...payload,
        };

        state.staff.push(newStaff);
        await savePeopleState(activeTenant.id, state);
        return newStaff;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'staff', activeTenant.id] });
      },
    });
  },

  /**
   * Updates staff records, changing system permissions roles or payroll status.
   */
  useUpdateStaff: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Staff, Error, Staff>({
      mutationFn: async (payload) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        // Validation Checks
        validateEmail(payload.email);
        validatePhone(payload.phone);

        let updated: Staff | null = null;
        state.staff = state.staff.map((s) => {
          if (s.id === payload.id) {
            updated = { ...payload };
            return updated;
          }
          return s;
        });

        if (!updated) {
          throw new Error('Staff record node not recognized in registry.');
        }

        await savePeopleState(activeTenant.id, state);
        return updated;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'staff', activeTenant.id] });
      },
    });
  },

  /**
   * Soft deletes a staff record from the administrative roster.
   */
  useDeleteStaff: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<Staff, Error, string>({
      mutationFn: async (id) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        const state = await getPeopleState(activeTenant.id);

        let deleted: Staff | null = null;
        state.staff = state.staff.map((s) => {
          if (s.id === id) {
            deleted = { ...s, deleted_at: new Date().toISOString() };
            return deleted;
          }
          return s;
        });

        if (!deleted) {
          throw new Error('Staff record node not recognized in registry.');
        }

        await savePeopleState(activeTenant.id, state);
        return deleted;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['people', 'staff', activeTenant.id] });
      },
    });
  },
};
