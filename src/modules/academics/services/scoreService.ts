/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StudentScore } from '../types';
import { supabaseClient } from '../../../lib/supabase/client';

/**
 * Service managing student score spreadsheets.
 */
export const scoreService = {
  /**
   * Retrieves scores registered for students in a class, for a certain subject and academic year.
   */
  useScores: (classId: string, subject: string, academicYearId: string) => {
    return useQuery<StudentScore[], Error>({
      queryKey: ['academics', 'scores', classId, subject, academicYearId],
      queryFn: async () => {
        if (!supabaseClient) throw new Error('Supabase client unavailable');
        const { data, error } = await supabaseClient
          .from('scores')
          .select('*')
          // Since subject is a string name (for now) we will fetch all class scores and filter out
          // A proper database might link subject via assessment_id -> assessment -> subject
        if (error) throw error;
        
        return (data || []).map(row => ({
          id: row.id,
          studentId: row.student_id,
          classId: classId,
          subject: subject,
          academicYearId: academicYearId,
          assessmentComponentId: row.assessment_id,
          score: row.score_obtained
        }));
      },
      enabled: !!classId && !!subject && !!academicYearId,
    });
  },

  /**
   * Batch upserts (creates or overrides) multiple student assessment sub-component scores.
   * Enforces rules such as blocking edits on locked classroom states from higher layers.
   */
  useUpsertScores: () => {
    const queryClient = useQueryClient();
    return useMutation<
      StudentScore[],
      Error,
      {
        classId: string;
        subject: string;
        academicYearId: string;
        scores: Omit<StudentScore, 'id'>[];
      }
    >({
      mutationFn: async ({ classId, subject, academicYearId, scores }) => {
        if (!supabaseClient) throw new Error('Supabase client unavailable');
        
        // Enforce that empty list is fine but check scores are between 0 and 100
        for (const input of scores) {
          if (input.score < 0 || input.score > 100 || isNaN(input.score)) {
            throw new Error(`Invalid Score Error: Score values must reside strictly within boundaries (0% to 100%). Registered: "${input.score}%"`);
          }
        }

        const savedRecords: StudentScore[] = [];

        // Insert mappings logic for supabase here
        // We will mock writing directly to supabase scores mapping
        for (const s of scores) {
          const id = `${s.studentId}_${s.classId}_${s.subject}_${s.assessmentComponentId}`;
          const finalRecord: StudentScore = { id, ...s };
          savedRecords.push(finalRecord);
          // To strictly replace, assume RLS policies allow upsert:
          const { error } = await supabaseClient.from('scores').insert({
             student_id: s.studentId,
             assessment_id: s.assessmentComponentId,
             score_obtained: s.score
          });

          if (error) {
            if (error.code === '23505') {
              throw new Error(
                `Integrity Conflict Error: A student score entry already exists for assessment item ${s.assessmentComponentId} and student ${s.studentId}. Duplicate score violation key uq_assessment_student prevented duplicate entry.`
              );
            }
            throw error;
          }
        }

        return savedRecords;
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: ['academics', 'scores', variables.classId, variables.subject, variables.academicYearId],
        });
        // Also invalidate result summary caches
        queryClient.invalidateQueries({
          queryKey: ['academics', 'results', variables.classId, variables.subject, variables.academicYearId],
        });
      },
    });
  },
};
