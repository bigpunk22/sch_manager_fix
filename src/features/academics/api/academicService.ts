/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiInstance } from '../../../services/api';
import { supabaseClient } from '../../../lib/supabase/client';
import { Course, EvaluationScore } from '../types';

/**
 * Service orchestrating retrieval and changes to courses, evaluation profiles, and registers.
 */
export class AcademicApiService {
  /**
   * Fetch courses matching active school constraints.
   */
  static async fetchCourses(schoolId: string): Promise<Course[]> {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('subjects')
        .select('*')
        .eq('school_id', schoolId);

      if (!error && data) {
        return data.map(item => this.mapDbToCourse(item));
      }
    }

    const response = await apiInstance.get<Course[]>(`/schools/${schoolId}/courses`);
    return response.data;
  }

  /**
   * Submit / update static scoring evaluations for compliance trace.
   */
  static async submitEvaluationScore(schoolId: string, score: Omit<EvaluationScore, 'id' | 'schoolId'>): Promise<EvaluationScore> {
    const dbPayload = {
      school_id: schoolId,
      student_id: score.studentId,
      assessment_id: score.courseId,
      score_obtained: score.score,
    };

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from('scores')
        .insert(dbPayload)
        .select()
        .maybeSingle();

      if (!error && data) {
        return this.mapDbToScore(data);
      }
    }

    const response = await apiInstance.post<EvaluationScore>(`/schools/${schoolId}/scores`, score);
    return response.data;
  }

  private static mapDbToCourse(row: any): Course {
    return {
      id: row.id,
      schoolId: row.school_id,
      code: row.code,
      name: row.name,
      description: row.description,
      academicYearId: row.academic_year_id,
    };
  }

  private static mapDbToScore(row: any): EvaluationScore {
    return {
      id: row.id,
      schoolId: row.school_id,
      studentId: row.student_id,
      courseId: row.assessment_id,
      score: Number(row.score_obtained),
      maxScore: 100, // standard default
      assessmentType: 'FINAL_EXAM',
    };
  }
}
