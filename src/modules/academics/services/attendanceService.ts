/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StudentAttendance } from '../types';
import { supabaseClient } from '../../../lib/supabase/client';
import { AuditApiService } from '../../../features/audit/api/auditService';
import { AuditAction } from '../../../features/audit/types';

/**
 * Service orchestrating retrieval and modification of Student Attendance registers.
 */
export const attendanceService = {
  /**
   * Retrieves attendance records registered for a specific Classroom and discrete calendar Day.
   */
  useAttendance: (classId: string, date: string) => {
    return useQuery<StudentAttendance[], Error>({
      queryKey: ['academics', 'attendance', classId, date],
      queryFn: async () => {
        if (!supabaseClient) throw new Error('Supabase client unvailable');
        const { data, error } = await supabaseClient
          .from('attendance')
          .select('*')
          .eq('class_id', classId)
          .eq('date', date);
          
        if (error) throw error;
        return (data || []).map(row => ({
          id: row.id,
          studentId: row.student_id,
          classId: row.class_id,
          date: row.date,
          status: row.status,
          remarks: row.remarks
        }));
      },
      enabled: !!classId && !!date,
    });
  },

  /**
   * Commits/Updates a batch of student attendance entries for a class on a specific day.
   */
  useMarkAttendance: () => {
    const queryClient = useQueryClient();
    return useMutation<StudentAttendance[], Error, { date: string; classId: string; records: Omit<StudentAttendance, 'id'>[] }>({
      mutationFn: async ({ date, classId, records }) => {
        if (!supabaseClient) throw new Error('Supabase client unvailable');
        
        // Remove existing first to replace smoothly
        await supabaseClient.from('attendance')
               .delete()
               .eq('class_id', classId)
               .eq('date', date);

        const dbRecords = records.map(r => ({
          student_id: r.studentId,
          class_id: r.classId,
          date: r.date,
          status: r.status,
          remarks: r.remarks || null
        }));

        const { data, error } = await supabaseClient
          .from('attendance')
          .insert(dbRecords)
          .select();

        if (error) {
          if (error.code === '23505') {
            throw new Error(
              `Integrity Conflict Error: A student attendance registry record for this workspace, date, and student combination already exists. Complete verification key uq_school_student_date failed.`
            );
          }
          throw error;
        }
        return (data || []).map(row => ({
          id: row.id,
          studentId: row.student_id,
          classId: row.class_id,
          date: row.date,
          status: row.status,
          remarks: row.remarks
        }));
      },
      onSuccess: (data, variables) => {
        queryClient.invalidateQueries({
          queryKey: ['academics', 'attendance', variables.classId, variables.date],
        });
        AuditApiService.logAction({
          action: AuditAction.ATTENDANCE_SUBMITTED,
          entityName: 'attendance',
          entityId: `${variables.date}_${variables.classId}`,
          newValue: data,
        });
      },
    });
  },
};
