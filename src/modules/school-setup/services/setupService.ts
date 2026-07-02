/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  SchoolIdentity,
  AcademicYear,
  AcademicPeriod,
  AssessmentComponent,
  GradingSystem,
  GradeThreshold,
} from '../types';
import { usePlatform } from '../../../store';
import { supabaseClient } from '../../../lib/supabase/client';

// ----------------------------------------------------
// DB STATUS MAPS FOR ACADEMIC YEARS & PERIODS
// ----------------------------------------------------
const mapYearStatusToDb = (status: 'active' | 'archived' | 'planned'): 'current' | 'completed' | 'upcoming' => {
  if (status === 'active') return 'current';
  if (status === 'archived') return 'completed';
  return 'upcoming';
};

const mapYearStatusFromDb = (status: string): 'active' | 'archived' | 'planned' => {
  if (status === 'current') return 'active';
  if (status === 'completed') return 'archived';
  return 'planned';
};

// ----------------------------------------------------
// UTILITIES AND VALIDATIONS
// ----------------------------------------------------

export function areDatesOverlapping(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return new Date(startA) <= new Date(endB) && new Date(startB) <= new Date(endA);
}

export function countPeriodOverlaps(periods: AcademicPeriod[]): string[] {
  const overlapDescriptions: string[] = [];
  for (let i = 0; i < periods.length; i++) {
    for (let j = i + 1; j < periods.length; j++) {
      if (
        areDatesOverlapping(
          periods[i].startDate,
          periods[i].endDate,
          periods[j].startDate,
          periods[j].endDate
        )
      ) {
        overlapDescriptions.push(
          `Conflict between "${periods[i].name}" and "${periods[j].name}" scheduling boundaries.`
        );
      }
    }
  }
  return overlapDescriptions;
}

export function countGradeOverlaps(thresholds: GradeThreshold[]): string[] {
  const overlapDescriptions: string[] = [];
  const sorted = [...thresholds].sort((a, b) => a.minPercent - b.minPercent);
  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];
    if (current.maxPercent >= next.minPercent) {
      overlapDescriptions.push(
        `Grade overlap conflict between "${current.grade}" (max: ${current.maxPercent}%) and "${next.grade}" (min: ${next.minPercent}%).`
      );
    }
  }
  return overlapDescriptions;
}

// ----------------------------------------------------
// THE ACTUAL SERVICE INTERFACE (NO LOCAL STORAGE)
// ----------------------------------------------------

export const setupService = {
  // Fetch Full School Identity from 'schools' settings
  useIdentity: () => {
    const { activeTenant } = usePlatform();
    return useQuery<SchoolIdentity, Error>({
      queryKey: ['setup', 'identity', activeTenant.id],
      queryFn: async () => {
        if (!supabaseClient) throw new Error('Supabase Client Offline');
        const { data, error } = await supabaseClient
          .from('schools')
          .select('*')
          .eq('id', activeTenant.id)
          .single();

        if (error || !data) {
          return {
            name: activeTenant.name || 'Greenwood International School',
            logoUrl: '',
            country: 'United States',
            currency: 'USD ($)',
            timezone: 'America/New_York (EST)',
            schoolType: 'k12',
          };
        }

        const settings = data.settings || {};
        return {
          name: data.name,
          logoUrl: settings.logoUrl || '',
          country: settings.country || 'United States',
          currency: settings.currency || 'USD ($)',
          timezone: settings.timezone || 'America/New_York (EST)',
          schoolType: settings.schoolType || 'k12',
        };
      },
    });
  },

  // Save School Identity directly to Supabase
  useUpdateIdentity: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<SchoolIdentity, Error, SchoolIdentity>({
      mutationFn: async (updated) => {
        if (!supabaseClient) throw new Error('Supabase Client Offline');

        const { data: currentSchool } = await supabaseClient
          .from('schools')
          .select('settings')
          .eq('id', activeTenant.id)
          .single();

        const currentSettings = currentSchool?.settings || {};

        const { error } = await supabaseClient
          .from('schools')
          .update({
            name: updated.name,
            settings: {
              ...currentSettings,
              logoUrl: updated.logoUrl,
              country: updated.country,
              currency: updated.currency,
              timezone: updated.timezone,
              schoolType: updated.schoolType,
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', activeTenant.id);

        if (error) throw error;
        return updated;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'identity', activeTenant.id] });
      },
    });
  },

  // Fetch Academic Years list from DB
  useAcademicYears: () => {
    const { activeTenant } = usePlatform();
    return useQuery<AcademicYear[], Error>({
      queryKey: ['setup', 'academicYears', activeTenant.id],
      queryFn: async () => {
        if (!supabaseClient) return [];
        const { data, error } = await supabaseClient
          .from('academic_years')
          .select('*')
          .eq('school_id', activeTenant.id)
          .order('start_date', { ascending: false });

        if (error || !data) return [];

        return data.map((row: any) => ({
          id: row.id,
          name: row.name,
          startDate: row.start_date,
          endDate: row.end_date,
          status: mapYearStatusFromDb(row.status),
        }));
      },
    });
  },

  // Create an Academic Year (and archive previous active if active)
  useCreateAcademicYear: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<AcademicYear, Error, Omit<AcademicYear, 'id'>>({
      mutationFn: async (newYear) => {
        if (!supabaseClient) throw new Error('Supabase client offline');

        if (newYear.status === 'active') {
          // Archive other years of this school
          await supabaseClient
            .from('academic_years')
            .update({ status: 'completed' })
            .eq('school_id', activeTenant.id)
            .eq('status', 'current');
        }

        const { data, error } = await supabaseClient
          .from('academic_years')
          .insert({
            school_id: activeTenant.id,
            name: newYear.name,
            start_date: newYear.startDate,
            end_date: newYear.endDate,
            status: mapYearStatusToDb(newYear.status),
          })
          .select()
          .single();

        if (error) throw error;

        return {
          id: data.id,
          name: data.name,
          startDate: data.start_date,
          endDate: data.end_date,
          status: mapYearStatusFromDb(data.status),
        };
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'academicYears', activeTenant.id] });
      },
    });
  },

  // Update Status of Academic Year
  useUpdateAcademicYearStatus: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<AcademicYear, Error, { id: string; status: 'active' | 'archived' | 'planned' }>({
      mutationFn: async ({ id, status }) => {
        if (!supabaseClient) throw new Error('Supabase client offline');

        if (status === 'active') {
          // Archive any other active year
          await supabaseClient
            .from('academic_years')
            .update({ status: 'completed' })
            .eq('school_id', activeTenant.id)
            .eq('status', 'current');
        }

        const { data, error } = await supabaseClient
          .from('academic_years')
          .update({
            status: mapYearStatusToDb(status),
            updated_at: new Date().toISOString()
          })
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;

        return {
          id: data.id,
          name: data.name,
          startDate: data.start_date,
          endDate: data.end_date,
          status: mapYearStatusFromDb(data.status),
        };
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'academicYears', activeTenant.id] });
      },
    });
  },

  // Fetch Academic Periods from academic_periods table
  usePeriods: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<AcademicPeriod[], Error>({
      queryKey: ['setup', 'periods', activeTenant.id, academicYearId],
      queryFn: async () => {
        if (!supabaseClient || !academicYearId) return [];
        
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(academicYearId);
        if (!isUuid) return [];

        const { data, error } = await supabaseClient
          .from('academic_periods')
          .select('*')
          .eq('academic_year_id', academicYearId);

        if (error || !data) return [];

        return data.map((row: any, index: number) => ({
          id: row.id,
          academicYearId: row.academic_year_id,
          name: row.name,
          startDate: row.start_date,
          endDate: row.end_date,
          sortOrder: index,
        }));
      },
      enabled: !!academicYearId,
    });
  },

  // Update periods inside academic_periods
  useUpdatePeriods: (academicYearId: string) => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<AcademicPeriod[], Error, AcademicPeriod[]>({
      mutationFn: async (updatedList) => {
        if (!supabaseClient || !academicYearId) throw new Error('Client or Year Required');

        const overlaps = countPeriodOverlaps(updatedList);
        if (overlaps.length > 0) {
          throw new Error(overlaps.join(' '));
        }

        // Delete existing periods for this academic year
        await supabaseClient
          .from('academic_periods')
          .delete()
          .eq('academic_year_id', academicYearId);

        // Insert new ones
        const recordsToInsert = updatedList.map((item) => ({
          school_id: activeTenant.id,
          academic_year_id: academicYearId,
          name: item.name,
          start_date: item.startDate,
          end_date: item.endDate,
          status: 'upcoming',
        }));

        if (recordsToInsert.length > 0) {
          const { error } = await supabaseClient
            .from('academic_periods')
            .insert(recordsToInsert);
          if (error) throw error;
        }

        return updatedList;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'periods', activeTenant.id, academicYearId] });
      },
    });
  },

  // Fetch Assessment Components (stored inside school settings grouped by year)
  useAssessments: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<AssessmentComponent[], Error>({
      queryKey: ['setup', 'assessments', activeTenant.id, academicYearId],
      queryFn: async () => {
        if (!supabaseClient) return [];
        const { data, error } = await supabaseClient
          .from('schools')
          .select('settings')
          .eq('id', activeTenant.id)
          .single();

        if (error || !data) return [];
        const allComps = data.settings?.assessments || [];
        return allComps.filter((a: any) => a.academicYearId === academicYearId);
      },
      enabled: !!academicYearId,
    });
  },

  // Batch update assessments
  useUpdateAssessments: (academicYearId: string) => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<AssessmentComponent[], Error, AssessmentComponent[]>({
      mutationFn: async (updatedList) => {
        if (!supabaseClient) throw new Error('Client Offline');

        const totalWeight = updatedList.reduce((sum, item) => sum + item.weight, 0);
        if (totalWeight !== 100 && updatedList.length > 0) {
          throw new Error(`Total weight allocation must sum up to exactly 100%. Current: ${totalWeight}%`);
        }

        const { data: sc } = await supabaseClient
          .from('schools')
          .select('settings')
          .eq('id', activeTenant.id)
          .single();

        const currentSettings = sc?.settings || {};
        const otherAssessments = (currentSettings.assessments || []).filter(
          (a: any) => a.academicYearId !== academicYearId
        );

        const newAssessments = [...otherAssessments, ...updatedList];

        const { error } = await supabaseClient
          .from('schools')
          .update({
            settings: {
              ...currentSettings,
              assessments: newAssessments,
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', activeTenant.id);

        if (error) throw error;
        return updatedList;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'assessments', activeTenant.id, academicYearId] });
      },
    });
  },

  // Fetch Grading Config from school settings
  useGradingSystem: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<GradingSystem, Error>({
      queryKey: ['setup', 'gradingSystem', activeTenant.id, academicYearId],
      queryFn: async () => {
        const defaultGrading: GradingSystem = {
          academicYearId,
          mode: 'percentage',
          thresholds: [
            { id: `g-a-${Date.now()}`, grade: 'A', minPercent: 90, maxPercent: 100, gpaPoint: 4.0 },
            { id: `g-b-${Date.now()}`, grade: 'B', minPercent: 80, maxPercent: 89, gpaPoint: 3.0 },
            { id: `g-c-${Date.now()}`, grade: 'C', minPercent: 70, maxPercent: 79, gpaPoint: 2.0 },
            { id: `g-d-${Date.now()}`, grade: 'D', minPercent: 60, maxPercent: 69, gpaPoint: 1.0 },
            { id: `g-f-${Date.now()}`, grade: 'F', minPercent: 0, maxPercent: 59, gpaPoint: 0.0 },
          ],
        };

        if (!supabaseClient) return defaultGrading;

        const { data, error } = await supabaseClient
          .from('schools')
          .select('settings')
          .eq('id', activeTenant.id)
          .single();

        if (error || !data) return defaultGrading;

        const allGradings = data.settings?.gradings || [];
        const grading = allGradings.find((g: any) => g.academicYearId === academicYearId);

        return grading || defaultGrading;
      },
      enabled: !!academicYearId,
    });
  },

  // Update Grading System Config safely
  useUpdateGradingSystem: (academicYearId: string) => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<GradingSystem, Error, GradingSystem>({
      mutationFn: async (updated) => {
        if (!supabaseClient) throw new Error('Client Offline');

        const overlaps = countGradeOverlaps(updated.thresholds);
        if (overlaps.length > 0) {
          throw new Error(overlaps.join(' '));
        }

        const { data: sc } = await supabaseClient
          .from('schools')
          .select('settings')
          .eq('id', activeTenant.id)
          .single();

        const currentSettings = sc?.settings || {};
        const otherGradings = (currentSettings.gradings || []).filter(
          (g: any) => g.academicYearId !== academicYearId
        );

        const newGradings = [...otherGradings, updated];

        const { error } = await supabaseClient
          .from('schools')
          .update({
            settings: {
              ...currentSettings,
              gradings: newGradings,
            },
            updated_at: new Date().toISOString()
          })
          .eq('id', activeTenant.id);

        if (error) throw error;
        return updated;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['setup', 'gradingSystem', activeTenant.id, academicYearId] });
      },
    });
  },
};
