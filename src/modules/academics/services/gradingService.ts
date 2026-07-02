/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GradeThreshold, AssessmentComponent } from '../../school-setup/types';

/**
 * Grading Calculations Engine.
 * Implements strict rules for weighted percentage calculations and grade bracket resolution.
 */
export const gradingService = {
  /**
   * Resolves a cumulative percentage score (0 - 100) against school-setup grading rules.
   * 
   * @param totalPercentage The calculated weighted integer percentage
   * @param thresholds List of configured grading thresholds from Setup config
   * @returns Object containing resolved label grade and GPA score point
   */
  resolveGrade: (totalPercentage: number, thresholds: GradeThreshold[]) => {
    // If no thresholds exist, fall back to universal default values
    const sortedThresholds = thresholds && thresholds.length > 0 
      ? [...thresholds].sort((a, b) => b.minPercent - a.minPercent)
      : [
          { id: '1', grade: 'A', minPercent: 90, maxPercent: 100, gpaPoint: 4.0 },
          { id: '2', grade: 'B', minPercent: 80, maxPercent: 89, gpaPoint: 3.0 },
          { id: '3', grade: 'C', minPercent: 70, maxPercent: 79, gpaPoint: 2.0 },
          { id: '4', grade: 'D', minPercent: 60, maxPercent: 69, gpaPoint: 1.0 },
          { id: '5', grade: 'F', minPercent: 0, maxPercent: 59, gpaPoint: 0.0 },
        ];

    const matched = sortedThresholds.find(
      (t) => totalPercentage >= t.minPercent && totalPercentage <= t.maxPercent
    );

    if (matched) {
      return {
        grade: matched.grade,
        gpaPoint: matched.gpaPoint ?? 0.0,
      };
    }

    // Fall back to F if not matching any range safely (extreme edge cases)
    return {
      grade: 'F',
      gpaPoint: 0.0,
    };
  },

  /**
   * Calculates the overall weighted score for a collection of component scores.
   * Weight allocations are resolved contextually (e.g. assignments: 20%, midterm: 30%, exam: 50%).
   * 
   * @param componentScores Maps `{ [componentId]: scorePercentage }`
   * @param components Active setup evaluation component weight models
   */
  calculateWeightedTotal: (
    componentScores: Record<string, number>,
    components: AssessmentComponent[]
  ): number => {
    if (!components || components.length === 0) return 0;

    let aggregateValue = 0;

    for (const comp of components) {
      const rawScore = componentScores[comp.id] ?? 0;
      // Weight calculations: e.g. Score of 80% with a weight of 20% contributes (80 * 0.20) = 16 points
      const contribution = (rawScore * comp.weight) / 100;
      aggregateValue += contribution;
    }

    return parseFloat(aggregateValue.toFixed(2));
  },

  /**
   * Checks if any student score cells remain blank or unentered.
   * Prompts validation failures during submittal if true.
   * 
   * @param studentIds List of students enrolled in the classroom
   * @param components Active setup assessment component schemas
   * @param scores Current registered score list in database memory for class & subject
   */
  validateScoreSheetCompletion: (
    studentIds: string[],
    components: AssessmentComponent[],
    scores: { studentId: string; assessmentComponentId: string; score?: number }[]
  ): { ok: boolean; missingCount: number } => {
    let missingEntriesCount = 0;

    for (const sId of studentIds) {
      for (const comp of components) {
        const entry = scores.find(
          (sc) => sc.studentId === sId && sc.assessmentComponentId === comp.id
        );
        if (!entry || entry.score === undefined || isNaN(entry.score)) {
          missingEntriesCount++;
        }
      }
    }

    return {
      ok: missingEntriesCount === 0,
      missingCount: missingEntriesCount,
    };
  },
};
