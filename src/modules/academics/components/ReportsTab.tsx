/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { studentService } from '../../people/services/studentService';
import { classService } from '../../people/services/classService';
import { setupService } from '../../school-setup/services/setupService';
import { scoreService } from '../services/scoreService';
import { resultService } from '../services/resultService';
import { attendanceService } from '../services/attendanceService';
import { gradingService } from '../services/gradingService';
import * as Lucide from 'lucide-react';

interface ReportsTabProps {
  academicYearId: string;
}

export default function ReportsTab({ academicYearId }: ReportsTabProps) {
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // Queries
  const { data: students, isLoading: loadingStudents } = studentService.useStudents(academicYearId);
  const { data: classes, isLoading: loadingClasses } = classService.useClasses(academicYearId);
  const { data: assignments, isLoading: loadingAssignments } = classService.useAssignments(academicYearId);
  const { data: assessments, isLoading: loadingAssessments } = setupService.useAssessments(academicYearId);
  const { data: gradingScale, isLoading: loadingGradingScale } = setupService.useGradingSystem(academicYearId);
  const { data: academicsState, isLoading: loadingAcademics } = resultService.useAcademicsState();

  // Auto-select first active student
  useEffect(() => {
    if (students && students.length > 0 && !selectedStudentId) {
      const activeArr = students.filter((s) => s.status === 'active');
      if (activeArr.length > 0) {
        setSelectedStudentId(activeArr[0].id);
      }
    }
  }, [students, selectedStudentId]);

  const activeStudent = students?.find((s) => s.id === selectedStudentId);
  const studentClass = classes?.find((c) => c.id === activeStudent?.classId);

  // Compile calculations for selected student
  const compileStudentReportCard = () => {
    if (!activeStudent || !assessments || !gradingScale || !assignments || !academicsState) return null;

    const db = academicsState;
    
    // 1. Core subjects in class stream (derived from assignments)
    const classSubjectsSet = new Set(
      assignments.filter((asg) => asg.classId === activeStudent.classId).map((asg) => asg.subject)
    );
    const uniqueSubjects = Array.from(classSubjectsSet);

    // 2. Fetch weights and thresholds
    const activeComponents = assessments.filter((comp) => comp.academicYearId === academicYearId);
    const thresholds = gradingScale.thresholds || [];

    // 3. Match scores per subject
    const subjectScoresList = uniqueSubjects.map((subject) => {
      const subjectScoresMap: Record<string, number> = {};
      let hasScores = false;

      for (const comp of activeComponents) {
        const scoreRecord = db.scores.find(
          (sc) =>
            sc.studentId === activeStudent.id &&
            sc.classId === activeStudent.classId &&
            sc.subject === subject &&
            sc.academicYearId === academicYearId &&
            sc.assessmentComponentId === comp.id
        );
        if (scoreRecord) {
          subjectScoresMap[comp.id] = scoreRecord.score;
          hasScores = true;
        } else {
          subjectScoresMap[comp.id] = 0; // Default undefined entries
        }
      }

      // Check results workflow lifecycle status
      const lifecycle = db.resultStatuses.find(
        (r) => r.classId === activeStudent.classId && r.subject === subject && r.academicYearId === academicYearId
      );
      const isPublished = lifecycle?.status === 'published' || lifecycle?.status === 'locked';

      const weightedTotal = gradingService.calculateWeightedTotal(subjectScoresMap, activeComponents);
      const { grade, gpaPoint } = gradingService.resolveGrade(weightedTotal, thresholds);

      return {
        subject,
        componentScores: subjectScoresMap,
        weightedTotal,
        grade,
        gpaPoint,
        hasScores,
        isPublished,
      };
    });

    // 4. Counts attendance marks
    const studentAttendance = db.attendance.filter(
      (att) => att.studentId === activeStudent.id && att.classId === activeStudent.classId
    );
    const totalDaysCount = studentAttendance.length;
    const daysPresentCount = studentAttendance.filter((att) => att.status === 'present' || att.status === 'late').length;
    const daysLateCount = studentAttendance.filter((att) => att.status === 'late').length;
    const daysAbsentCount = studentAttendance.filter((att) => att.status === 'absent').length;

    const attendRate = totalDaysCount > 0 ? Math.round((daysPresentCount / totalDaysCount) * 100) : 100;

    // Filter list to only subjects that have been officially PUBLISHED by the school administration!
    const publishedReports = subjectScoresList.filter((item) => item.isPublished);

    // 5. Cumulative calculations
    const scoreSum = publishedReports.reduce((sum, item) => sum + item.weightedTotal, 0);
    const gpaSum = publishedReports.reduce((sum, item) => sum + item.gpaPoint, 0);
    
    const overallAverage = publishedReports.length > 0 ? parseFloat((scoreSum / publishedReports.length).toFixed(1)) : 0;
    const overallGpa = publishedReports.length > 0 ? parseFloat((gpaSum / publishedReports.length).toFixed(2)) : 0;

    return {
      subjects: subjectScoresList,
      publishedReports,
      attendance: {
        totalDays: totalDaysCount,
        present: daysPresentCount,
        late: daysLateCount,
        absent: daysAbsentCount,
        rate: attendRate,
      },
      overallAverage,
      overallGpa,
    };
  };

  const reportCard = compileStudentReportCard();

  if (loadingStudents || loadingClasses || loadingAssessments || loadingAcademics) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500 font-mono text-xs animate-pulse">
        <Lucide.RefreshCw className="w-6 h-6 animate-spin text-indigo-650 mb-2" />
        <span>Compiling performance analytical reports...</span>
      </div>
    );
  }

  const activeStudentsList = students?.filter((s) => s.status === 'active') || [];

  return (
    <div className="space-y-6" id="reports_workspace">
      
      {/* Select Student Selector */}
      <div className="border border-slate-200 bg-white p-5 rounded-xl shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono">Select Target Pupil</label>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full mt-1.5 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-indigo-505 bg-slate-50 text-slate-700 font-sans"
          >
            {activeStudentsList.map((st) => {
              const cl = classes?.find((c) => c.id === st.classId);
              return (
                <option key={st.id} value={st.id}>
                  {st.name} &mdash; ({cl ? cl.name : 'Unassigned Class'})
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center justify-end">
          {reportCard && (
            <button
              onClick={() => window.print()}
              className="px-4.5 py-2.5 bg-slate-800 hover:bg-slate-900 border border-slate-700 hover:border-slate-800 text-white font-bold rounded-lg text-xs cursor-pointer shadow-xs flex items-center gap-2 transition-colors print:hidden"
            >
              <Lucide.Printer className="w-4 h-4" />
              <span>Print Assessment Sheet</span>
            </button>
          )}
        </div>
      </div>

      {/* Official printable Report Card sheet block */}
      {activeStudent && reportCard ? (
        <div className="border border-slate-300 bg-white rounded-xl shadow-md overflow-hidden p-6 sm:p-10 space-y-8 print:border-0 print:shadow-none print:p-0" id="report_card_printout">
          
          {/* Official Letterhead Branded Header */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 pb-6 border-b-2 border-slate-800 text-center sm:text-left">
            <div className="space-y-2">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-indigo-805 tracking-tighter">
                <Lucide.GraduationCap className="w-8 h-8 text-indigo-600" />
                <strong className="text-xl font-black text-slate-900 font-mono tracking-tight uppercase">Greenwood International School</strong>
              </div>
              <p className="text-[9px] text-slate-400 font-semibold font-mono uppercase tracking-widest max-w-sm mt-0.5">
                Educational Ledger Systems &bull; Unified Academic Transcript Bureau
              </p>
            </div>

            <div className="text-center sm:text-right font-mono">
              <h2 className="text-xs font-bold font-mono uppercase bg-slate-100 border border-slate-250 px-3 py-1.5 rounded-lg text-slate-800 inline-block">
                Official Report Card Transcript
              </h2>
              <div className="text-[10px] text-slate-400 font-semibold mt-2">Evaluation Session ID: {academicYearId}</div>
            </div>
          </div>

          {/* Student Dossier Meta Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="block text-[9px] uppercase font-bold text-slate-450 font-mono">Pupil Demography Full Name</span>
              <strong className="font-bold text-slate-800 text-sm mt-0.5 block">{activeStudent.name}</strong>
            </div>

            <div>
              <span className="block text-[9px] uppercase font-bold text-slate-450 font-mono">Enrollment Register Code</span>
              <strong className="font-mono text-slate-700 text-sm mt-0.5 block">{activeStudent.admissionNumber}</strong>
            </div>

            <div>
              <span className="block text-[9px] uppercase font-bold text-slate-450 font-mono">Class Cohort Group</span>
              <strong className="font-semibold text-slate-700 text-sm mt-0.5 block">{studentClass ? studentClass.name : 'Unknown'}</strong>
            </div>

            <div>
              <span className="block text-[9px] uppercase font-bold text-slate-450 font-mono">Attendance Rate Tally</span>
              <strong className="font-mono text-indigo-600 text-sm mt-0.5 block">{reportCard.attendance.rate}% Avg ({reportCard.attendance.present} Present / {reportCard.attendance.totalDays} Day(s))</strong>
            </div>
          </div>

          {/* Core grades matrix table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden shadow-2xs">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-300 text-[10px] font-mono uppercase font-bold text-slate-700 tracking-wider">
              Subject Level Performance Assessments
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100/30 text-slate-600 font-mono font-medium text-[9px] uppercase">
                  <th className="p-3.5 pl-5">Subject Unit</th>
                  {assessments?.filter((comp) => comp.academicYearId === academicYearId).map((comp) => (
                    <th key={comp.id} className="p-3.5 text-center min-w-[70px]">
                      {comp.name} ({comp.weight}%)
                    </th>
                  ))}
                  <th className="p-3.5 text-center bg-indigo-50/20 text-indigo-900 border-l border-slate-200">Total %</th>
                  <th className="p-3.5 text-center bg-indigo-50/30 text-indigo-900">Grade</th>
                  <th className="p-3.5 text-center">GPA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reportCard.subjects.map((item) => (
                  <tr key={item.subject} className="hover:bg-slate-50/10">
                    <td className="p-3.5 pl-5 font-semibold text-slate-800">{item.subject}</td>
                    
                    {assessments?.filter((comp) => comp.academicYearId === academicYearId).map((comp) => {
                      const score = item.componentScores[comp.id];
                      return (
                        <td key={comp.id} className="p-3.5 text-center font-mono font-medium text-slate-600">
                          {item.isPublished ? `${score}%` : (
                            <span className="text-slate-300 text-[10px] italic">Unpublished</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="p-3.5 text-center font-mono font-bold bg-indigo-50/5 text-slate-805 border-l border-slate-200">
                      {item.isPublished ? `${item.weightedTotal}%` : <span className="text-slate-350 italic text-[10px]">Pending</span>}
                    </td>

                    <td className="p-3.5 text-center bg-indigo-50/10">
                      {item.isPublished ? (
                        <span className="px-2 py-0.5 rounded font-black font-mono text-[11px] bg-slate-102 border border-slate-200 shadow-3xs">
                          {item.grade}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[9px] font-semibold italic">Draft</span>
                      )}
                    </td>

                    <td className="p-3.5 text-center font-mono font-bold text-slate-700">
                      {item.isPublished ? item.gpaPoint.toFixed(1) : <span className="text-slate-350 font-normal">&mdash;</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Transcript Overview totals cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 border border-slate-250 bg-slate-50 rounded-xl flex items-center justify-between">
              <div>
                <span className="block text-[8px] uppercase font-bold text-slate-450 font-mono tracking-wider">Overall GPA Point Range</span>
                <strong className="text-3xl font-black text-slate-850 mt-1 block tracking-tight font-mono">{reportCard.overallGpa.toFixed(2)}</strong>
              </div>
              <span className="text-[10px] text-slate-400 font-mono italic">Scale: Max 4.0 Points</span>
            </div>

            <div className="p-5 border border-slate-250 bg-slate-50 rounded-xl flex items-center justify-between">
              <div>
                <span className="block text-[8px] uppercase font-bold text-slate-450 font-mono tracking-wider">Cumulative Average Rating</span>
                <strong className="text-3xl font-black text-slate-850 mt-1 block tracking-tight font-mono">{reportCard.overallAverage}%</strong>
              </div>
              <span className="text-[10px] text-slate-400 font-mono italic">Weight aggregate sum</span>
            </div>
          </div>

          {/* Official Seals and Signature certificaton block */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8 text-[11px]">
            <div className="space-y-3">
              <span className="block uppercase font-bold text-slate-400 font-mono text-[9px] tracking-wider">Educational certification seals</span>
              <p className="text-slate-550 leading-relaxed text-[10px]">
                This ledger acts as the school's certified academic transcript record for the specified term. Grading calculations are locked following school-setup verification rules. Re-modifying active values is strictly forbidden unless authorized by the Board of Registrars.
              </p>
            </div>

            <div className="flex justify-between md:justify-end gap-12 font-mono text-center pt-4 md:pt-0">
              <div className="space-y-4">
                <div className="h-8 border-b border-slate-350 w-36"></div>
                <div className="text-[9px] uppercase font-bold text-slate-450">Class Lead Teacher</div>
              </div>

              <div className="space-y-4">
                <div className="h-8 flex items-end justify-center w-36 font-sans italic text-slate-400 text-xs text-indigo-700 px-2 leading-none border-b border-slate-350">
                  Dr. Charles Xavier
                </div>
                <div className="text-[9px] uppercase font-bold text-slate-450">School Regent / Administrator</div>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="border border-slate-200 bg-white p-12 text-center rounded-xl">
          <p className="text-xs text-slate-400 font-mono">No active students found in the roster.</p>
        </div>
      )}

    </div>
  );
}
