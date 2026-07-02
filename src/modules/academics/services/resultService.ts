/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ClassResultsSummary, ClassSubjectStatus, ResultStatus, StudentSubjectSummary } from '../types';
import { gradingService } from './gradingService';
import { usePlatform } from '../../../store';
import { AuditApiService } from '../../../features/audit/api/auditService';
import { AuditAction } from '../../../features/audit/types';
import { getPeopleState } from '../../people/services/dbState';
import { supabaseClient } from '../../../lib/supabase/client';

// Helper to fetch academics database state directly from Supabase
async function getAcademicsStateFromSupabase(schoolId: string) {
  if (!supabaseClient) return { scores: [], resultStatuses: [], attendance: [] };
  try {
    const { data, error } = await supabaseClient
      .from('schools')
      .select('settings')
      .eq('id', schoolId)
      .single();

    if (error || !data) {
      return { scores: [], resultStatuses: [], attendance: [] };
    }

    const academics = data.settings?.academics || {};
    return {
      scores: academics.scores || [],
      resultStatuses: academics.resultStatuses || [],
      attendance: academics.attendance || []
    };
  } catch (err) {
    console.error('Failed to load academics state:', err);
    return { scores: [], resultStatuses: [], attendance: [] };
  }
}

// Helper to save academics state back to Supabase
async function saveAcademicsStateToSupabase(schoolId: string, state: any) {
  if (!supabaseClient) return;
  try {
    const { data } = await supabaseClient
      .from('schools')
      .select('settings')
      .eq('id', schoolId)
      .single();

    const currentSettings = data?.settings || {};

    await supabaseClient
      .from('schools')
      .update({
        settings: {
          ...currentSettings,
          academics: state
        },
        updated_at: new Date().toISOString()
      })
      .eq('id', schoolId);
  } catch (err) {
    console.error('Failed to save academics state in Supabase:', err);
  }
}

// Helper to extract setup state (grading/thresholds) from Supabase school settings
async function getSetupStateInService(schoolId: string) {
  if (!supabaseClient) return null;
  try {
    const { data } = await supabaseClient
      .from('schools')
      .select('settings')
      .eq('id', schoolId)
      .single();
    return data?.settings || null;
  } catch {
    return null;
  }
}

export const resultService = {
  /**
   * Retrieves the entire academics state (scores, resultStatuses) from Supabase
   */
  useAcademicsState: () => {
    const { activeTenant } = usePlatform();
    return useQuery({
      queryKey: ['academics', 'state', activeTenant.id],
      queryFn: async () => {
        return getAcademicsStateFromSupabase(activeTenant.id);
      },
      enabled: !!activeTenant?.id,
    });
  },

  /**
   * Retrieves all registered Class Subject result status records for the school system
   */
  useResultStatuses: (academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<ClassSubjectStatus[], Error>({
      queryKey: ['academics', 'resultStatuses', activeTenant.id, academicYearId],
      queryFn: async () => {
        const db = await getAcademicsStateFromSupabase(activeTenant.id);
        return db.resultStatuses.filter((r: any) => r.academicYearId === academicYearId);
      },
      enabled: !!academicYearId && !!activeTenant?.id,
    });
  },

  /**
   * Aggregates database scores, students, components, and grading scales
   */
  useClassResultsSummary: (classId: string, subject: string, academicYearId: string) => {
    const { activeTenant } = usePlatform();
    return useQuery<ClassResultsSummary, Error>({
      queryKey: ['academics', 'results', activeTenant.id, classId, subject, academicYearId],
      queryFn: async () => {
        // 1. Gather People directory state
        const peopleDb = await getPeopleState(activeTenant.id);
        const studentsInClass = peopleDb.students.filter(
          (s) => s.classId === classId && s.academicYearId === academicYearId && s.status === 'active'
        );
        const activeClass = peopleDb.classes.find((c) => c.id === classId);

        // 2. Fetch Setup thresholds & assessment weights from database
        const setup = await getSetupStateInService(activeTenant.id);
        const components = setup?.assessments?.filter((a: any) => a.academicYearId === academicYearId) || [];
        const gradingConfig = setup?.gradings?.find((g: any) => g.academicYearId === academicYearId);
        const thresholds = gradingConfig?.thresholds || [];

        // 3. Load Academics scores database
        const academicDb = await getAcademicsStateFromSupabase(activeTenant.id);
        const matchScores = academicDb.scores.filter(
          (s: any) => s.classId === classId && s.subject === subject && s.academicYearId === academicYearId
        );

        // 4. Resolve the active approval lifecycle status
        let lifecycle = academicDb.resultStatuses.find(
          (r: any) => r.classId === classId && r.subject === subject && r.academicYearId === academicYearId
        );

        if (!lifecycle) {
          lifecycle = {
            id: `${classId}_${subject}`,
            classId,
            subject,
            academicYearId,
            status: 'draft',
          };
        }

        // 5. Aggregate calculations per student
        const studentSummaries: StudentSubjectSummary[] = studentsInClass.map((st) => {
          const studentScoresMap: Record<string, number> = {};
          
          for (const comp of components) {
            const scoreRecord = matchScores.find(
              (sc: any) => sc.studentId === st.id && sc.assessmentComponentId === comp.id
            );
            studentScoresMap[comp.id] = scoreRecord ? scoreRecord.score : 0;
          }

          const totalWeighted = gradingService.calculateWeightedTotal(studentScoresMap, components);
          const { grade, gpaPoint } = gradingService.resolveGrade(totalWeighted, thresholds);

          return {
            studentId: st.id,
            studentName: st.name,
            admissionNumber: st.admissionNumber,
            scores: studentScoresMap,
            totalWeightedScore: totalWeighted,
            grade,
            gpaPoint,
          };
        });

        // 6. Aggregate global classroom stats
        const studentCount = studentSummaries.length;
        const totalWeightedSum = studentSummaries.reduce((sum, item) => sum + item.totalWeightedScore, 0);
        const averagePercentage = studentCount > 0 ? parseFloat((totalWeightedSum / studentCount).toFixed(2)) : 0;
        const passCount = studentSummaries.filter((st) => st.grade !== 'F').length;

        return {
          classId,
          className: activeClass ? activeClass.name : 'Unknown Class',
          subject,
          academicYearId,
          status: lifecycle.status,
          students: studentSummaries,
          averagePercentage,
          passCount,
          rejectionReason: lifecycle.rejectionReason,
        };
      },
      enabled: !!classId && !!subject && !!academicYearId && !!activeTenant?.id,
    });
  },

  /**
   * Promotes results database status to 'submitted'
   */
  useSubmitResults: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassSubjectStatus, Error, { classId: string; subject: string; academicYearId: string; teacherId: string }>({
      mutationFn: async ({ classId, subject, academicYearId, teacherId }) => {
        const db = await getAcademicsStateFromSupabase(activeTenant.id);

        const peopleDb = await getPeopleState(activeTenant.id);
        const activeStudentIds = peopleDb.students
          .filter((s) => s.classId === classId && s.academicYearId === academicYearId && s.status === 'active')
          .map((s) => s.id);

        const setup = await getSetupStateInService(activeTenant.id);
        const components = setup?.assessments?.filter((a: any) => a.academicYearId === academicYearId) || [];

        const scoresSlice = db.scores.filter(
          (sc: any) => sc.classId === classId && sc.subject === subject && sc.academicYearId === academicYearId
        );

        const completeness = gradingService.validateScoreSheetCompletion(activeStudentIds, components, scoresSlice);
        if (!completeness.ok) {
          throw new Error(`Incomplete Gradebook Error: Cannot submit empty score sheets. There are currently ${completeness.missingCount} pending/empty assessment cell inputs.`);
        }

        const id = `${classId}_${subject}`;
        const existingIdx = db.resultStatuses.findIndex((item: any) => item.id === id);

        const updated: ClassSubjectStatus = {
          id,
          classId,
          subject,
          academicYearId,
          status: 'submitted',
          submittedBy: teacherId,
          submittedAt: new Date().toISOString(),
          rejectionReason: undefined,
        };

        if (existingIdx !== -1) {
          db.resultStatuses[existingIdx] = updated;
        } else {
          db.resultStatuses.push(updated);
        }

        await saveAcademicsStateToSupabase(activeTenant.id, db);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['academics', 'resultStatuses', activeTenant.id, data.academicYearId] });
        queryClient.invalidateQueries({ queryKey: ['academics', 'results', activeTenant.id, data.classId, data.subject, data.academicYearId] });
      },
    });
  },

  /**
   * Approves a class-subject results sheet
   */
  useApproveResults: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassSubjectStatus, Error, { classId: string; subject: string; academicYearId: string; ApproverId: string }>({
      mutationFn: async ({ classId, subject, academicYearId, ApproverId }) => {
        const db = await getAcademicsStateFromSupabase(activeTenant.id);
        const id = `${classId}_${subject}`;

        const existingIdx = db.resultStatuses.findIndex((item: any) => item.id === id);
        if (existingIdx === -1) {
          throw new Error('Process Error: Results lifecycle context is not initialized or still empty.');
        }

        const record = db.resultStatuses[existingIdx];
        if (record.status !== 'submitted') {
          throw new Error(`Security Exception: Cannot approve result ledgers in status: "${record.status}". Must be Submitted.`);
        }

        const updated: ClassSubjectStatus = {
          ...record,
          status: 'approved',
          approvedBy: ApproverId,
          approvedAt: new Date().toISOString(),
        };

        db.resultStatuses[existingIdx] = updated;
        await saveAcademicsStateToSupabase(activeTenant.id, db);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['academics', 'resultStatuses', activeTenant.id, data.academicYearId] });
        queryClient.invalidateQueries({ queryKey: ['academics', 'results', activeTenant.id, data.classId, data.subject, data.academicYearId] });
        AuditApiService.logAction({
          action: AuditAction.SCORES_APPROVED,
          entityName: 'scores',
          entityId: data.id,
          newValue: data,
        });
      },
    });
  },

  /**
   * Rejects a submitted result compilation
   */
  useRejectResults: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassSubjectStatus, Error, { classId: string; subject: string; academicYearId: string; reason: string }>({
      mutationFn: async ({ classId, subject, academicYearId, reason }) => {
        if (!reason.trim()) {
          throw new Error('Validation Failure: Log commentary must clarify a rejection reasoning.');
        }

        const db = await getAcademicsStateFromSupabase(activeTenant.id);
        const id = `${classId}_${subject}`;

        const existingIdx = db.resultStatuses.findIndex((item: any) => item.id === id);
        if (existingIdx === -1) {
          throw new Error('Process Error: Results lifecycle context is not found.');
        }

        const record = db.resultStatuses[existingIdx];
        const updated: ClassSubjectStatus = {
          ...record,
          status: 'draft',
          rejectionReason: reason,
        };

        db.resultStatuses[existingIdx] = updated;
        await saveAcademicsStateToSupabase(activeTenant.id, db);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['academics', 'resultStatuses', activeTenant.id, data.academicYearId] });
        queryClient.invalidateQueries({ queryKey: ['academics', 'results', activeTenant.id, data.classId, data.subject, data.academicYearId] });
      },
    });
  },

  /**
   * Publishes approved grades
   */
  usePublishResults: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassSubjectStatus, Error, { classId: string; subject: string; academicYearId: string }>({
      mutationFn: async ({ classId, subject, academicYearId }) => {
        const db = await getAcademicsStateFromSupabase(activeTenant.id);
        const id = `${classId}_${subject}`;

        const existingIdx = db.resultStatuses.findIndex((item: any) => item.id === id);
        if (existingIdx === -1) {
          throw new Error('Validation Error: Cannot publish without approval context state initialization.');
        }

        const record = db.resultStatuses[existingIdx];
        if (record.status !== 'approved') {
          throw new Error('Business Rule Violation: Results can only be published after receiving Admin or School Administrator approval.');
        }

        const updated: ClassSubjectStatus = {
          ...record,
          status: 'published',
        };

        db.resultStatuses[existingIdx] = updated;
        await saveAcademicsStateToSupabase(activeTenant.id, db);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['academics', 'resultStatuses', activeTenant.id, data.academicYearId] });
        queryClient.invalidateQueries({ queryKey: ['academics', 'results', activeTenant.id, data.classId, data.subject, data.academicYearId] });
      },
    });
  },

  /**
   * Safe lock of results
   */
  useLockResults: () => {
    const queryClient = useQueryClient();
    const { activeTenant } = usePlatform();
    return useMutation<ClassSubjectStatus, Error, { classId: string; subject: string; academicYearId: string }>({
      mutationFn: async ({ classId, subject, academicYearId }) => {
        const db = await getAcademicsStateFromSupabase(activeTenant.id);
        const id = `${classId}_${subject}`;

        const existingIdx = db.resultStatuses.findIndex((item: any) => item.id === id);
        if (existingIdx === -1) {
          throw new Error('Workflow Error: Record lifecycle not set.');
        }

        const record = db.resultStatuses[existingIdx];
        const updated: ClassSubjectStatus = {
          ...record,
          status: 'locked',
        };

        db.resultStatuses[existingIdx] = updated;
        await saveAcademicsStateToSupabase(activeTenant.id, db);
        return updated;
      },
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: ['academics', 'resultStatuses', activeTenant.id, data.academicYearId] });
        queryClient.invalidateQueries({ queryKey: ['academics', 'results', activeTenant.id, data.classId, data.subject, data.academicYearId] });
      },
    });
  },
};
