import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Award,
  FileText,
  Download,
  LogOut,
  Loader2,
  RefreshCw,
  ExternalLink,
  Camera,
  Edit3,
  Clock,
  Calendar,
  BookOpen,
  Upload,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  QrCode,
  Link2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCourseFlatLessons } from '../data/catalog';
import {
  saveLessonProgress,
  updateEnrollmentProgress,
  submitAssignment,
  issueCertificate,
  createPlannerTask,
  updatePlannerTask,
  deletePlannerTask,
  updateUserProfile,
  deleteCourseFromFirestore,
  logUserActivity,
} from '../lib/store';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { CourseCard } from '../components/CourseCard';
import { PlaySpeechButton } from '../components/AudioRecorderButton';
import { SaceBrochureCurveHeader, SaceSectionHeading, SaceQuoteBubbles } from '../components/BrochureMotifs';
import { SaceCricosEmblem } from '../components/BrandMark';
import { ProgressRing } from '../components/AchievementCelebration';
import { PublishCourseModal } from '../components/PublishCourseModal';
import { QrPaymentModal } from '../components/QrPaymentModal';
import type {
  AppRoute,
  Course,
  Enrollment,
  PlannerCategory,
  PlannerTask,
  TaskActionTarget,
} from '../types';

function mapCategoryToPracticeModule(category: PlannerCategory): string {
  switch (category) {
    case 'Speaking':
      return 'Speak';
    case 'Pronunciation':
      return 'Pronunciation';
    case 'Reading':
      return 'Read';
    case 'Listening':
      return 'Listen';
    case 'Writing':
      return 'Write';
    case 'Grammar':
    case 'Vocabulary':
      return 'Grammar';
    default:
      return 'Speak';
  }
}

function getTaskActionLabel(task: PlannerTask): string {
  if (task.actionTarget === 'player' || task.category === 'Lesson' || task.category === 'Assignment') {
    return 'Open Lesson';
  }
  if (task.actionTarget === 'exams' || task.category === 'Exam Prep') {
    return 'Take Mock Exam';
  }
  if (task.actionTarget === 'assessment') {
    return 'Take Assessment';
  }
  if (task.actionTarget === 'courses') {
    return 'Browse Courses';
  }
  if (task.actionTarget === 'practice') {
    const mod = task.actionModule || mapCategoryToPracticeModule(task.category);
    return `Start ${mod}`;
  }
  return `Open ${mapCategoryToPracticeModule(task.category)}`;
}

function openTaskAction(
  task: PlannerTask,
  navigate: (next: AppRoute) => void,
  courses: Course[],
  activeEnrollments: Enrollment[]
) {
  if (task.actionTarget === 'assessment') {
    navigate({ view: 'assessment' });
    return;
  }
  if (task.actionTarget === 'exams' || task.category === 'Exam Prep') {
    navigate({ view: 'dashboard', tab: 'exams' });
    return;
  }
  if (task.actionTarget === 'courses') {
    navigate({ view: 'courses' });
    return;
  }
  if (task.actionTarget === 'player' || task.category === 'Lesson' || task.category === 'Assignment') {
    const targetCourseId = task.actionCourseId || activeEnrollments[0]?.courseId;
    const course = courses.find((c) => c.courseId === targetCourseId);
    if (course) {
      const lessonId =
        task.actionLessonId || course.modules?.[0]?.lessons?.[0]?.id;
      navigate({
        view: 'dashboard',
        tab: 'player',
        courseId: course.courseId,
        lessonId,
      });
      return;
    }
    navigate({ view: 'courses' });
    return;
  }
  const practiceModule = task.actionModule || mapCategoryToPracticeModule(task.category);
  navigate({ view: 'dashboard', tab: 'practice', practiceModule });
}

export const DashboardHomeTab: React.FC = () => {
  const {
    firebaseUser,
    profile,
    enrollments,
    courses,
    plannerTasks,
    practiceSessions,
    mockAttempts,
    certificates,
    assessments,
    navigate,
    syncCourseTasks,
    refreshUserData,
    showToast,
    triggerAchievement,
  } = useApp();

  const [syncingTasks, setSyncingTasks] = useState(false);
  const [resubmitCourse, setResubmitCourse] = useState<{ course: Course; enrollment: Enrollment } | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const todayTasks = plannerTasks.filter((t) => t.dueDate <= today);
  const doneCount = todayTasks.filter((t) => t.completed).length;
  const taskPct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0;

  const activeEnrollments = enrollments.filter(
    (e) => e.paymentStatus === 'free' || e.paymentStatus === 'verified'
  );
  const pendingEnrollments = enrollments.filter(
    (e) => e.paymentStatus === 'pending_payment' || e.paymentStatus === 'rejected'
  );
  const avgCoursePct = activeEnrollments.length
    ? Math.round(activeEnrollments.reduce((s, e) => s + (e.progressPct || 0), 0) / activeEnrollments.length)
    : 0;
  const latestAssessment = assessments[0];
  const xpTotal =
    activeEnrollments.reduce((s, e) => s + e.completedCount * 50, 0) +
    plannerTasks.filter((t) => t.completed).length * 25 +
    practiceSessions.length * 30 +
    mockAttempts.length * 80 +
    certificates.length * 150;

  const handleSync = async () => {
    setSyncingTasks(true);
    try {
      const added = await syncCourseTasks();
      if (added > 0) {
        showToast(`Aligned ${added} new task(s) with your enrolled courses.`, 'success');
      } else {
        showToast('Your daily tasks are already aligned with your active courses.', 'info');
      }
    } finally {
      setSyncingTasks(false);
    }
  };

  const handleToggleTask = async (task: PlannerTask) => {
    const nextDone = !task.completed;
    await updatePlannerTask(task.taskId, { completed: nextDone });
    await refreshUserData();
    if (nextDone && firebaseUser) {
      logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || undefined,
        userEmail: profile?.email || undefined,
        action: 'Completed Daily Task',
        category: 'course',
        details: `Completed task: ${task.title}`,
        targetId: task.taskId,
      });
      triggerAchievement({
        title: 'Task Completed!',
        subtitle: `Great consistency finishing "${task.title}". Keep your study streak going!`,
        badgeLabel: 'Daily Milestone',
        xpEarned: 25,
        tone: 'emerald',
      });
    }
  };

  return (
    <div className="space-y-8">
      <SaceBrochureCurveHeader
        eyebrow="SACE Student Portal · Learning Dashboard"
        title={`Welcome back, ${profile?.fullName?.split(' ')[0] || 'Student'}`}
        subtitle={
          profile?.cefrLevel && profile.cefrLevel !== 'Unassessed'
            ? `Estimated level: CEFR ${profile.cefrLevel} · Target: ${profile.targetOutcome || 'Build fluency'} · ${xpTotal} Achievement XP`
            : 'Take the free 6-skill placement assessment to unlock tailored courses and study recommendations.'
        }
        rightSlot={
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-3 rounded-xl bg-white/95 text-[#1C1524] px-4 py-2.5 shadow-md">
              <ProgressRing
                pct={todayTasks.length ? taskPct : avgCoursePct}
                size={54}
                strokeWidth={5}
                accentColor="#520380"
                sublabel={todayTasks.length ? 'Today' : 'Courses'}
              />
              <div className="text-left">
                <div className="text-[11px] font-semibold text-[#520380] inline-flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5 text-[#FFB025]" />
                  {xpTotal} XP
                </div>
                <div className="text-xs text-[#5C5366]">
                  {certificates.length} cert{certificates.length === 1 ? '' : 's'} earned
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate({ view: 'dashboard', tab: 'practice' })}
                className="rounded-lg bg-[#FFB025] px-4 py-2 text-xs font-bold text-[#1C1524] hover:brightness-95 whitespace-nowrap"
              >
                Open Practice Lab
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'assessment' })}
                className="rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
              >
                {latestAssessment ? 'Retake Assessment' : 'Take Assessment'}
              </button>
            </div>
          </div>
        }
      />

      {!profile?.assessmentCompleted && (
        <div className="rounded-xl border border-[#FFB025]/60 bg-[#FFF8E6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#1C1524]">
            <Sparkles className="h-5 w-5 text-[#520380] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#520380]">Complete your English placement assessment</strong>
              <p className="text-xs text-[#5C5366] mt-0.5">
                Get your CEFR level estimate and unlock personalized daily tasks aligned with your goals.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'assessment' })}
            className="rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white shrink-0"
          >
            Start Assessment →
          </button>
        </div>
      )}

      {/* Summary metrics strip — Brochure Dual Rule Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Courses', value: String(activeEnrollments.length), sub: pendingEnrollments.length ? `${pendingEnrollments.length} pending proof` : 'Unlocked programmes' },
          {
            label: "Today's Tasks",
            value: todayTasks.length ? `${doneCount}/${todayTasks.length}` : '0',
            sub: `${taskPct}% complete today`,
          },
          { label: 'Mock Attempts', value: String(mockAttempts.length), sub: 'IELTS & PTE (3 levels)' },
          { label: 'Certificates', value: String(certificates.length), sub: 'PDF & verifiable online' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#E4DCEB] bg-white p-5 relative overflow-hidden shadow-xs hover:shadow-md hover:border-[#520380]/30 transition-all"
          >
            <div className="absolute top-0 inset-x-0 flex flex-col">
              <div className="h-[3px] bg-[#E8A322]" />
              <div className="h-[4px] bg-[#520380]" />
            </div>
            <div className="pt-1 text-xs font-semibold uppercase tracking-wide text-[#5C5366]">{stat.label}</div>
            <div className="mt-1.5 font-display text-3xl font-bold text-[#520380] tabular-nums">{stat.value}</div>
            <div className="mt-0.5 text-xs text-[#5C5366]">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Enrolled Courses + Today's Learning Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-end justify-between gap-3">
            <SaceSectionHeading title="My Courses" />
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="text-xs font-semibold text-[#520380] hover:underline whitespace-nowrap pb-1"
            >
              Browse Catalogue →
            </button>
          </div>
          {activeEnrollments.length === 0 && pendingEnrollments.length === 0 ? (
            <div className="rounded-xl border border-[#E7E3EC] bg-white p-8 text-center">
              <BookOpen className="h-8 w-8 text-[#520380]/50 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-[#1C1524]">No courses enrolled yet</p>
              <p className="mt-1 text-xs text-[#5C5366]">
                Enrol in a free or paid course to automatically align your Today's Learning Tasks.
              </p>
              <button
                type="button"
                onClick={() => navigate({ view: 'courses' })}
                className="mt-4 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
              >
                Explore Courses
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeEnrollments.map((enr) => {
                const course = courses.find((c) => c.courseId === enr.courseId);
                return (
                  <div
                    key={enr.enrollmentId}
                    className="rounded-xl border border-[#E7E3EC] bg-white p-5 flex items-center gap-4"
                  >
                    <ProgressRing
                      pct={enr.progressPct || 0}
                      size={58}
                      strokeWidth={5}
                      accentColor={enr.progressPct >= 80 ? '#10B981' : '#520380'}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-bold text-[#1C1524] truncate">
                        {enr.courseTitle}
                      </h3>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[#5C5366] tabular-nums">
                        <span>{enr.completedCount}/{enr.totalLessons} lessons</span>
                        <span>·</span>
                        <span className="font-semibold text-emerald-700">Active</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            view: 'dashboard',
                            tab: 'player',
                            courseId: enr.courseId,
                            lessonId: course?.modules?.[0]?.lessons?.[0]?.id,
                          })
                        }
                        className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-[#F6F0FA] px-3 py-1.5 text-xs font-semibold text-[#520380] hover:bg-[#520380] hover:text-white transition-colors"
                      >
                        Resume Lesson <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {pendingEnrollments.map((enr) => {
                const course = courses.find((c) => c.courseId === enr.courseId);
                const rejected = enr.paymentStatus === 'rejected';
                return (
                  <div
                    key={enr.enrollmentId}
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      rejected ? 'border-red-200 bg-red-50/60' : 'border-[#FFB025]/60 bg-[#FFF8E6]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-semibold text-[#1C1524] truncate">
                          {enr.courseTitle}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs ${rejected ? 'text-red-700' : 'text-[#5C5366]'}`}>
                        {rejected
                          ? `Proof rejected: ${enr.rejectionReason || 'Please upload a clearer receipt.'}`
                          : 'QR payment proof submitted — awaiting Admin/Superadmin verification to unlock access.'}
                      </p>
                    </div>
                    {course && (
                      <button
                        type="button"
                        onClick={() => setResubmitCourse({ course, enrollment: enr })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        {rejected ? 'Resubmit Proof' : 'Update Proof'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <SaceSectionHeading title="Today's Learning Tasks" />
            <div className="flex items-center gap-2 pb-1">
              {activeEnrollments.length > 0 && (
                <button
                  type="button"
                  disabled={syncingTasks}
                  onClick={handleSync}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCEB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#520380] hover:bg-[#F6F0FA] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingTasks ? 'animate-spin' : ''}`} />
                  Sync Courses
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate({ view: 'dashboard', tab: 'planner' })}
                className="text-xs font-semibold text-[#520380] hover:underline whitespace-nowrap"
              >
                Open Planner →
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
            {todayTasks.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs text-[#5C5366]">
                  No tasks scheduled for today yet.
                </p>
                <div className="flex justify-center gap-2">
                  {activeEnrollments.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSync}
                      className="rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Align with My Courses
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'dashboard', tab: 'planner' })}
                    className="rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs font-semibold text-[#520380]"
                  >
                    Open Daily Planner
                  </button>
                </div>
              </div>
            ) : (
              todayTasks.slice(0, 6).map((task) => {
                const isCourseTask = Boolean(task.actionCourseId);
                return (
                  <div key={task.taskId} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        className="mt-0.5 text-[#520380] shrink-0"
                        aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#5C5366]/50 hover:text-[#520380]" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-medium ${
                            task.completed ? 'line-through text-[#5C5366]' : 'text-[#1C1524]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#5C5366] tabular-nums">
                          <span>{task.category} · {task.durationMinutes} min</span>
                          {isCourseTask && (
                            <span className="inline-block rounded bg-[#F6F0FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#520380]">
                              Course Aligned
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openTaskAction(task, navigate, courses, activeEnrollments)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#520380] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#3B025C] transition-colors whitespace-nowrap shrink-0"
                    >
                      {getTaskActionLabel(task)}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Practice & Mock Exam Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E7E3EC] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#1C1524]">Recent Mock Examination Results</h2>
          {mockAttempts.length === 0 ? (
            <p className="mt-2 text-xs text-[#5C5366]">
              No mock tests attempted yet. Choose Easy, Medium, or High level in our IELTS &amp; PTE Mock Centre.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5 text-sm">
              {mockAttempts.slice(0, 4).map((m) => (
                <li key={m.attemptId} className="flex items-center justify-between gap-3 py-1.5 border-b border-[#E7E3EC] last:border-0">
                  <div className="min-w-0">
                    <span className="text-[#1C1524] font-medium truncate block">{m.testTitle}</span>
                    <span className="text-[11px] text-[#5C5366]">{m.difficulty || 'Medium'} Level</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#520380] tabular-nums whitespace-nowrap">
                    Est. {m.examType === 'IELTS' ? `Band ${m.overallScore}` : `${m.overallScore}/90`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => navigate({ view: 'dashboard', tab: 'exams' })}
            className="mt-4 text-xs font-semibold text-[#520380] hover:underline"
          >
            Go to IELTS &amp; PTE Mock Centre →
          </button>
        </div>

        <div className="rounded-xl border border-[#E7E3EC] bg-[#F6F0FA] p-6 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-[#FFB025]/25" />
          <h2 className="font-display text-base font-bold text-[#1C1524] relative">Recommended Next Step</h2>
          <p className="mt-2 text-sm text-[#5C5366] leading-relaxed relative">
            {latestAssessment?.recommendation ||
              'Complete the English Proficiency Assessment so SACE can tailor daily speaking, reading, and grammar tasks to your exact CEFR band.'}
          </p>
          <button
            type="button"
            onClick={() =>
              navigate(latestAssessment ? { view: 'dashboard', tab: 'practice' } : { view: 'assessment' })
            }
            className="relative mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B025C]"
          >
            {latestAssessment ? 'Start Multi-Level Practice Drill' : 'Take Free Assessment'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {resubmitCourse && (
        <QrPaymentModal
          course={resubmitCourse.course}
          existingEnrollment={resubmitCourse.enrollment}
          onClose={() => setResubmitCourse(null)}
          onSubmitted={async () => {
            await refreshUserData();
          }}
        />
      )}
    </div>
  );
};

export const MyCoursesTab: React.FC = () => {
  const { courses, enrollments, navigate } = useApp();
  const [showPublish, setShowPublish] = useState(false);
  const { refreshUserData, refreshCatalog } = useApp();

  const enrolledMap = new Map(enrollments.map((e) => [e.courseId, e]));
  const myCourses = courses.filter((c) => {
    const e = enrolledMap.get(c.courseId);
    return e && (e.paymentStatus === 'free' || e.paymentStatus === 'verified');
  });

  return (
    <div className="space-y-7">
      <SaceBrochureCurveHeader
        eyebrow="SACE Student Library"
        title="My Courses"
        subtitle="Continue your active lessons, explore approved trainer workshops, or publish your own course for admin review."
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPublish(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8A322] px-4 py-2.5 text-xs font-bold text-[#1C1524] hover:bg-[#FFB025] shadow-md whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Publish Your Course
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white hover:text-[#520380] transition-colors whitespace-nowrap"
            >
              Browse Catalogue
            </button>
          </div>
        }
      />

      {myCourses.length === 0 ? (
        <div className="rounded-xl border border-[#E7E3EC] bg-white p-12 text-center">
          <p className="font-display text-base font-semibold text-[#1C1524]">No active enrolments yet</p>
          <p className="mt-1 text-sm text-[#5C5366]">Explore our free foundations or paid exam-prep courses to get started.</p>
          <button
            type="button"
            onClick={() => navigate({ view: 'courses' })}
            className="mt-4 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Find a Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myCourses.map((course) => {
            const enr = enrolledMap.get(course.courseId);
            return (
              <CourseCard
                key={course.courseId}
                course={course}
                enrolled
                progressPct={enr?.progressPct || 0}
                onSelect={(cid) =>
                  navigate({
                    view: 'dashboard',
                    tab: 'player',
                    courseId: cid,
                    lessonId: course.modules[0]?.lessons[0]?.id,
                  })
                }
              />
            );
          })}
        </div>
      )}

      {showPublish && (
        <PublishCourseModal
          onClose={() => setShowPublish(false)}
          onSaved={async () => {
            await refreshUserData();
            await refreshCatalog();
          }}
        />
      )}
    </div>
  );
};

export const LessonPlayerTab: React.FC<{ courseId?: string; lessonId?: string }> = ({
  courseId,
  lessonId,
}) => {
  const {
    courses,
    enrollments,
    lessonProgress,
    firebaseUser,
    profile,
    navigate,
    refreshUserData,
    showToast,
    triggerAchievement,
  } = useApp();

  const course = courses.find((c) => c.courseId === courseId);
  const flatLessons = useMemo(() => (course ? getCourseFlatLessons(course) : []), [course]);
  const activeIdx = Math.max(
    0,
    flatLessons.findIndex((l) => l.id === lessonId)
  );
  const activeLesson = flatLessons[activeIdx];
  const enrollment = enrollments.find((e) => e.courseId === courseId);
  const isEnrolledActive = Boolean(
    enrollment && (enrollment.paymentStatus === 'free' || enrollment.paymentStatus === 'verified')
  );

  const [activePanel, setActivePanel] = useState<'notes' | 'classwork' | 'quiz' | 'resources'>('notes');
  const [classworkText, setClassworkText] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!course || !activeLesson) {
    return (
      <div className="rounded-xl border border-[#E7E3EC] bg-white p-10 text-center">
        <p className="text-sm text-[#5C5366]">Select a course to open the lesson player.</p>
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard', tab: 'courses' })}
          className="mt-4 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
        >
          Go to My Courses
        </button>
      </div>
    );
  }

  const completedIds = new Set(
    lessonProgress.filter((p) => p.courseId === course.courseId && p.completed).map((p) => p.lessonId)
  );
  const isLessonDone = completedIds.has(activeLesson.id);
  const existingRecord = lessonProgress.find(
    (p) => p.courseId === course.courseId && p.lessonId === activeLesson.id
  );

  const canAccess = isEnrolledActive || Boolean(activeLesson.isPreview);

  const handleMarkComplete = async (quizScore?: number) => {
    if (!firebaseUser || !isEnrolledActive) {
      showToast('Enrol in this course to save completion progress.', 'info');
      return;
    }
    setSaving(true);
    try {
      await saveLessonProgress({
        userId: firebaseUser.uid,
        courseId: course.courseId,
        lessonId: activeLesson.id,
        completed: true,
        quizScore,
        classworkResponse: classworkText.trim() || undefined,
        exists: Boolean(existingRecord),
      });
      if (classworkText.trim()) {
        await submitAssignment({
          userId: firebaseUser.uid,
          studentName: profile?.fullName || firebaseUser.displayName || 'Student',
          courseId: course.courseId,
          assignmentTitle: activeLesson.title,
          content: classworkText.trim(),
        });
      }
      await logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || undefined,
        userEmail: profile?.email || firebaseUser.email || undefined,
        action: 'Completed Lesson',
        category: 'lesson',
        details: `Completed "${activeLesson.title}" in ${course.title}${quizScore !== undefined ? ` (Quiz: ${quizScore}%)` : ''}`,
        targetId: course.courseId,
      });

      const nextCompletedCount = isLessonDone ? completedIds.size : completedIds.size + 1;
      let courseJustCompleted = false;
      if (enrollment) {
        const res = await updateEnrollmentProgress(
          enrollment.enrollmentId,
          nextCompletedCount,
          flatLessons.length,
          course.completionThresholdPct || 80
        );
        if (res.status === 'completed' && enrollment.status !== 'completed') {
          courseJustCompleted = true;
        }
      }
      await refreshUserData();
      if (courseJustCompleted) {
        triggerAchievement({
          title: 'Course Requirements Complete!',
          subtitle: `You reached the completion target for "${course.title}". Claim your downloadable PDF certificate now!`,
          badgeLabel: 'Course Graduated',
          xpEarned: 150,
          tone: 'gold',
        });
      } else if (!isLessonDone) {
        triggerAchievement({
          title: 'Lesson Completed!',
          subtitle: `Well done completing "${activeLesson.title}".${quizScore !== undefined ? ` Knowledge check score: ${quizScore}%.` : ''}`,
          badgeLabel: 'Progress Unlocked',
          xpEarned: 50,
          tone: 'purple',
        });
      } else {
        showToast('Lesson progress saved.', 'success');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleIssueCourseCert = async () => {
    if (!firebaseUser || !enrollment) return;
    setSaving(true);
    try {
      await issueCertificate({
        userId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'SACE Student',
        type: 'course',
        title: course.title,
        detail: `${course.durationWeeks}-week structured English programme · ${course.trainerName}`,
        scoreSummary: `Completed ${enrollment.progressPct}% of curriculum requirements`,
        isEstimate: false,
      });
      await logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || undefined,
        userEmail: profile?.email || undefined,
        action: 'Claimed Certificate',
        category: 'course',
        details: `Issued Course Completion Certificate for "${course.title}".`,
        targetId: course.courseId,
      });
      await refreshUserData();
      triggerAchievement({
        title: 'Certificate Issued!',
        subtitle: `Your verifiable PDF certificate for "${course.title}" is now ready in your Profile & Certificates tab.`,
        badgeLabel: 'SACE Graduate',
        xpEarned: 150,
        tone: 'gold',
      });
      navigate({ view: 'dashboard', tab: 'certificates' });
    } finally {
      setSaving(false);
    }
  };

  const quizScorePct = activeLesson.quiz?.length
    ? Math.round(
        (activeLesson.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length /
          activeLesson.quiz.length) *
          100
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard', tab: 'courses' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C5366] hover:text-[#520380]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Courses
        </button>
        {enrollment && (
          <div className="flex items-center gap-3 text-xs font-medium text-[#5C5366] tabular-nums">
            <span>
              Course Progress: <strong className="text-[#520380]">{enrollment.progressPct}%</strong>
            </span>
            {enrollment.progressPct >= (course.completionThresholdPct || 80) && (
              <button
                type="button"
                onClick={handleIssueCourseCert}
                className="inline-flex items-center gap-1 rounded-md bg-[#FFB025] px-3 py-1.5 text-xs font-bold text-[#1C1524]"
              >
                <Award className="h-3.5 w-3.5" />
                Claim Certificate
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl border border-[#E4DCEB] bg-white overflow-hidden shadow-sm">
            <div className="bg-[#520380] text-white p-6 sm:p-8 flex flex-col justify-between min-h-[240px] relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-14 h-64 w-64 rounded-full bg-[#E8A322]" />
              <div className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-48 rounded-full border border-white/25" />
              <div className="flex items-center justify-between gap-3 relative z-10">
                <span className="text-xs uppercase tracking-wider text-[#FFB025] font-semibold">
                  {activeLesson.partLabel} · {activeLesson.moduleTitle}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs text-white font-medium tabular-nums">
                  {activeLesson.durationMinutes} min
                </span>
              </div>
              <div className="my-6 relative z-10">
                <h1 className="font-display text-2xl sm:text-3xl font-bold leading-snug">{activeLesson.title}</h1>
                <p className="mt-2 text-sm text-white/90 max-w-2xl">{activeLesson.summary}</p>
              </div>
              {canAccess ? (
                <div className="flex flex-wrap items-center gap-3 relative z-10">
                  <PlaySpeechButton
                    text={activeLesson.mediaTranscript || `${activeLesson.title}. ${activeLesson.notes}`}
                    label="Listen to Lesson Audio"
                  />
                  {isLessonDone && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#FFB025]">
                      <CheckCircle2 className="h-4 w-4" /> Completed
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#FFB025] relative z-10">
                  Enrol and verify payment to unlock full lesson playback and activities.
                </p>
              )}
            </div>
            <div className="h-[5px] w-full bg-[#E8A322]" />

            <div className="p-6">
              <div className="flex flex-wrap gap-1 border-b border-[#E7E3EC] pb-3 mb-5">
                {(
                  [
                    { id: 'notes', label: 'Lesson Notes' },
                    { id: 'classwork', label: 'Classwork & Activity' },
                    ...(activeLesson.quiz?.length ? [{ id: 'quiz', label: 'Knowledge Check' }] : []),
                    { id: 'resources', label: 'Resources & Materials' },
                  ] as { id: 'notes' | 'classwork' | 'quiz' | 'resources'; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActivePanel(t.id)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      activePanel === t.id
                        ? 'bg-[#F6F0FA] text-[#520380]'
                        : 'text-[#5C5366] hover:text-[#1C1524]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activePanel === 'notes' && (
                <div className="text-sm text-[#1C1524] leading-relaxed whitespace-pre-line">
                  {activeLesson.notes}
                </div>
              )}

              {activePanel === 'classwork' && (
                <div className="space-y-4">
                  <p className="text-sm font-medium text-[#1C1524]">{activeLesson.classworkPrompt}</p>
                  <textarea
                    rows={5}
                    value={classworkText}
                    onChange={(e) => setClassworkText(e.target.value)}
                    placeholder="Write your classwork response here. It saves when you click Mark Completed."
                    className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm focus:border-[#520380] focus:outline-none"
                  />
                </div>
              )}

              {activePanel === 'quiz' && activeLesson.quiz && (
                <div className="space-y-5">
                  {activeLesson.quiz.map((q) => (
                    <div key={q.id} className="space-y-2.5">
                      <p className="text-sm font-semibold text-[#1C1524]">{q.question}</p>
                      <div className="space-y-2">
                        {q.options.map((opt, idx) => {
                          const picked = quizAnswers[q.id] === idx;
                          const showState = quizSubmitted && idx === q.correctIndex;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: idx }))}
                              className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-sm ${
                                showState
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                                  : picked
                                  ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]'
                                  : 'border-[#E7E3EC] bg-white hover:bg-[#FAF9FC]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
                        <p className="text-xs text-[#5C5366]">{q.explanation}</p>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setQuizSubmitted(true);
                      handleMarkComplete(quizScorePct);
                    }}
                    className="rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Submit Check &amp; Mark Complete
                  </button>
                  {quizSubmitted && (
                    <p className="text-xs font-semibold text-[#520380] tabular-nums">
                      Score: {quizScorePct}%
                    </p>
                  )}
                </div>
              )}

              {activePanel === 'resources' && (
                <div className="space-y-3">
                  {activeLesson.resources.length === 0 && !(course.materials && course.materials.length > 0) ? (
                    <p className="text-sm text-[#5C5366]">No extra downloadable files for this lesson.</p>
                  ) : (
                    <>
                      {activeLesson.resources.map((r) => (
                        <div key={r.label} className="rounded-lg border border-[#E7E3EC] p-4 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <FileText className="h-5 w-5 text-[#520380] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#1C1524] truncate">{r.label}</div>
                              <div className="text-xs text-[#5C5366]">{r.kind}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([r.content], { type: 'text/plain;charset=utf-8' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `${r.label.toLowerCase().replace(/\s+/g, '-')}.txt`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs font-medium text-[#520380] hover:bg-[#F6F0FA] shrink-0"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                        </div>
                      ))}
                      {course.materials?.map((m) => (
                        <div key={m.id} className="rounded-lg border border-[#E7E3EC] bg-[#FAF9FC] p-4 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <Link2 className="h-5 w-5 text-[#FFB025] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#1C1524] truncate">{m.title}</div>
                              <div className="text-xs text-[#5C5366] uppercase">{m.kind}{m.notes ? ` · ${m.notes}` : ''}</div>
                            </div>
                          </div>
                          {m.url && /^https?:\/\//.test(m.url) && (
                            <a
                              href={m.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                            >
                              Open <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              <div className="mt-8 pt-5 border-t border-[#E7E3EC] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() =>
                    navigate({
                      view: 'dashboard',
                      tab: 'player',
                      courseId: course.courseId,
                      lessonId: flatLessons[activeIdx - 1].id,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#1C1524] disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </button>

                <button
                  type="button"
                  disabled={saving || !canAccess}
                  onClick={() => handleMarkComplete()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C] disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isLessonDone ? 'Completed' : 'Mark as Completed'}
                </button>

                <button
                  type="button"
                  disabled={activeIdx >= flatLessons.length - 1}
                  onClick={() =>
                    navigate({
                      view: 'dashboard',
                      tab: 'player',
                      courseId: course.courseId,
                      lessonId: flatLessons[activeIdx + 1].id,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#1C1524] disabled:opacity-40"
                >
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4 rounded-xl border border-[#E7E3EC] bg-white p-5 h-fit">
          <h2 className="font-display text-sm font-bold text-[#1C1524]">{course.title}</h2>
          <p className="mt-1 text-xs text-[#5C5366] tabular-nums">
            {completedIds.size} of {flatLessons.length} lessons completed
          </p>
          <div className="mt-4 space-y-5">
            {course.modules.map((mod) => (
              <div key={mod.id}>
                <div className="text-xs font-semibold text-[#520380]">
                  {mod.partLabel} · {mod.title}
                </div>
                <ul className="mt-2 space-y-1">
                  {mod.lessons.map((l) => {
                    const active = l.id === activeLesson.id;
                    const done = completedIds.has(l.id);
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() =>
                            navigate({
                              view: 'dashboard',
                              tab: 'player',
                              courseId: course.courseId,
                              lessonId: l.id,
                            })
                          }
                          className={`w-full text-left flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                            active
                              ? 'bg-[#F6F0FA] font-semibold text-[#520380]'
                              : 'text-[#1C1524] hover:bg-[#FAF9FC]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-[#5C5366]/40 shrink-0" />
                          )}
                          <span className="truncate flex-1">{l.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};

export const DailyPlannerTab: React.FC = () => {
  const {
    firebaseUser,
    profile,
    courses,
    enrollments,
    plannerTasks,
    navigate,
    refreshUserData,
    seedStarterPlannerForUser,
    syncCourseTasks,
    showToast,
    triggerAchievement,
  } = useApp();

  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlannerCategory>('Speaking');
  const [actionTarget, setActionTarget] = useState<TaskActionTarget>('practice');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [duration, setDuration] = useState(20);
  const [adding, setAdding] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const activeEnrollments = enrollments.filter(
    (e) => e.paymentStatus === 'free' || e.paymentStatus === 'verified'
  );
  const today = new Date().toISOString().slice(0, 10);
  const filteredTasks = useMemo(() => {
    const sorted = [...plannerTasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (viewMode === 'daily') return sorted.filter((t) => t.dueDate <= today);
    return sorted;
  }, [plannerTasks, viewMode, today]);

  const completedPct = filteredTasks.length
    ? Math.round((filteredTasks.filter((t) => t.completed).length / filteredTasks.length) * 100)
    : 0;
  const totalMinutes = filteredTasks.reduce((sum, t) => sum + (t.durationMinutes || 0), 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !title.trim()) return;
    setAdding(true);
    try {
      await createPlannerTask(firebaseUser.uid, {
        title: title.trim(),
        category,
        dueDate,
        durationMinutes: duration,
        completed: false,
        source: 'student',
        actionTarget,
        actionModule: actionTarget === 'practice' ? mapCategoryToPracticeModule(category) : undefined,
        actionCourseId: actionTarget === 'player' ? activeEnrollments[0]?.courseId : undefined,
      });
      setTitle('');
      await refreshUserData();
      showToast('Task added with a direct action link.', 'success');
    } finally {
      setAdding(false);
    }
  };

  const handleGenerate = async () => {
    if (!firebaseUser) return;
    await seedStarterPlannerForUser(firebaseUser.uid, profile?.examInterest, profile?.cefrLevel);
    await refreshUserData();
    showToast('Starter daily plan generated with direct links.', 'success');
  };

  const handleSyncCourses = async () => {
    setSyncing(true);
    try {
      const added = await syncCourseTasks();
      showToast(
        added > 0
          ? `Added ${added} task(s) aligned with your enrolled courses.`
          : 'All enrolled course lessons are already queued.',
        added > 0 ? 'success' : 'info'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <SaceBrochureCurveHeader
        eyebrow="SACE Course-Aligned Study Plan"
        title="Daily Learning Planner"
        subtitle={`${filteredTasks.length} scheduled tasks · ${totalMinutes} planned minutes · Every task links directly to its lesson or Practice Lab drill.`}
        rightSlot={
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 rounded-xl bg-white/95 px-3.5 py-2 text-[#1C1524] shadow-md">
              <ProgressRing pct={completedPct} size={48} strokeWidth={5} accentColor="#520380" />
              <div className="text-xs">
                <div className="font-bold text-[#520380] tabular-nums">{completedPct}% Done</div>
                <div className="text-[#5C5366] capitalize">{viewMode} view</div>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              {activeEnrollments.length > 0 && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleSyncCourses}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E8A322] px-3.5 py-2 text-xs font-bold text-[#1C1524] hover:bg-[#FFB025]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  Sync Courses
                </button>
              )}
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-lg border border-white/40 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white hover:text-[#520380] transition-colors"
              >
                Auto-Generate
              </button>
            </div>
          </div>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex rounded-xl border border-[#E4DCEB] bg-white p-1">
          {(['daily', 'weekly'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                viewMode === m ? 'bg-[#520380] text-white' : 'text-[#5C5366] hover:bg-[#F6F0FA]'
              }`}
            >
              {m} View
            </button>
          ))}
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs text-[#5C5366]">
          <SaceQuoteBubbles size="sm" className="w-8 h-6" />
          <span>Consistent daily blocks build lasting fluency</span>
        </div>
      </div>

      {/* Add task form */}
      <form onSubmit={handleAdd} className="rounded-xl border border-[#E7E3EC] bg-white p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a learning task (e.g. Practise IELTS Task 2 essay)"
          className="sm:col-span-4 rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as PlannerCategory)}
          className="sm:col-span-2 rounded-lg border border-[#E7E3EC] bg-white px-3 py-2 text-sm"
        >
          {['Lesson', 'Speaking', 'Pronunciation', 'Reading', 'Listening', 'Writing', 'Grammar', 'Vocabulary', 'Exam Prep', 'Assignment'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={actionTarget}
          onChange={(e) => setActionTarget(e.target.value as TaskActionTarget)}
          className="sm:col-span-2 rounded-lg border border-[#E7E3EC] bg-white px-3 py-2 text-xs"
          title="Open destination when clicked"
        >
          <option value="practice">Link: Practice Lab</option>
          <option value="player">Link: Course Lesson</option>
          <option value="exams">Link: Mock Exam</option>
          <option value="assessment">Link: Assessment</option>
          <option value="courses">Link: Courses</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="sm:col-span-2 rounded-lg border border-[#E7E3EC] px-2.5 py-2 text-xs"
        />
        <input
          type="number"
          min={5}
          max={240}
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="sm:col-span-1 rounded-lg border border-[#E7E3EC] px-2 py-2 text-xs tabular-nums"
          title="Minutes"
        />
        <button
          type="submit"
          disabled={adding}
          className="sm:col-span-1 inline-flex items-center justify-center rounded-lg bg-[#520380] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3B025C]"
          title="Add Task"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5C5366]">
            No tasks in this view yet. Add a task above, click <strong>Sync with My Courses</strong>, or click <strong>Auto-Generate Tasks</strong>.
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div key={task.taskId} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={async () => {
                    const next = !task.completed;
                    await updatePlannerTask(task.taskId, { completed: next });
                    await refreshUserData();
                    if (next) {
                      triggerAchievement({
                        title: 'Task Completed!',
                        subtitle: `Nice work finishing "${task.title}"!`,
                        badgeLabel: 'Daily Progress',
                        xpEarned: 25,
                        tone: 'emerald',
                      });
                    }
                  }}
                  className="mt-0.5 text-[#520380] shrink-0"
                  aria-label="Toggle task completion"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#5C5366]/50" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className={`text-sm font-medium ${task.completed ? 'line-through text-[#5C5366]' : 'text-[#1C1524]'}`}>
                    {task.title}
                  </div>
                  <div className="text-xs text-[#5C5366] tabular-nums flex flex-wrap items-center gap-2 mt-0.5">
                    <span>{task.category} · {task.durationMinutes} min · Due {task.dueDate}</span>
                    {task.actionCourseId && (
                      <span className="rounded bg-[#F6F0FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#520380]">
                        Course Aligned
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openTaskAction(task, navigate, courses, activeEnrollments)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3B025C] whitespace-nowrap"
                >
                  {getTaskActionLabel(task)}
                  <ArrowRight className="h-3 w-3" />
                </button>
                <input
                  type="date"
                  value={task.dueDate}
                  onChange={async (e) => {
                    await updatePlannerTask(task.taskId, { dueDate: e.target.value });
                    await refreshUserData();
                  }}
                  className="rounded-md border border-[#E7E3EC] px-2 py-1 text-xs"
                  title="Reschedule"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await deletePlannerTask(task.taskId);
                    await refreshUserData();
                  }}
                  className="p-1.5 text-[#5C5366] hover:text-red-700"
                  title="Delete task"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const ProfileTab: React.FC = () => {
  const {
    firebaseUser,
    profile,
    courses,
    ownedCourses,
    enrollments,
    certificates,
    practiceSessions,
    mockAttempts,
    navigate,
    refreshUserData,
    refreshCatalog,
    showToast,
    triggerAchievement,
    logout,
  } = useApp();

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [mobile, setMobile] = useState(profile?.mobile || '');
  const [country, setCountry] = useState(profile?.country || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [goal, setGoal] = useState(profile?.learningGoals || '');
  const [target, setTarget] = useState(profile?.targetOutcome || '');
  const [examInterest, setExamInterest] = useState<string>(profile?.examInterest || 'General English');
  const [preferredSchedule, setPreferredSchedule] = useState(profile?.preferredSchedule || 'Weekday Evenings');
  const [preferredFormat, setPreferredFormat] = useState(profile?.preferredFormat || 'Self-paced + Practice Lab');
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyMinutes || 30);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [downloadingCertId, setDownloadingCertId] = useState<string | null>(null);

  const [publishOpen, setPublishOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [resubmitData, setResubmitData] = useState<{ course: Course; enrollment: Enrollment } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setMobile(profile.mobile || '');
    setCountry(profile.country || '');
    setBio(profile.bio || '');
    setGoal(profile.learningGoals || '');
    setTarget(profile.targetOutcome || '');
    setExamInterest(profile.examInterest || 'General English');
    setPreferredSchedule(profile.preferredSchedule || 'Weekday Evenings');
    setPreferredFormat(profile.preferredFormat || 'Self-paced + Practice Lab');
    setDailyMinutes(profile.dailyMinutes || 30);
  }, [profile]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxWidth: 320,
        maxHeight: 320,
        quality: 0.78,
        maxBytes: 180000,
      });
      await updateUserProfile(firebaseUser.uid, { photoUrl: dataUrl });
      await refreshUserData();
      showToast('Profile picture updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not upload photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSaving(true);
    try {
      await updateUserProfile(firebaseUser.uid, {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        country: country.trim(),
        bio: bio.trim(),
        learningGoals: goal.trim(),
        targetOutcome: target.trim(),
        examInterest: examInterest as 'IELTS' | 'PTE' | 'Both' | 'General English',
        preferredSchedule,
        preferredFormat,
        dailyMinutes: Math.max(10, Math.min(360, Number(dailyMinutes) || 30)),
      });
      await logUserActivity({
        userId: firebaseUser.uid,
        userName: fullName.trim(),
        userEmail: profile?.email || firebaseUser.email || undefined,
        action: 'Updated Profile Details',
        category: 'profile',
        details: 'Saved personal profile details and study preferences.',
      });
      await refreshUserData();
      triggerAchievement({
        title: 'Profile Updated!',
        subtitle: 'Your personal details and learning goals are saved.',
        badgeLabel: 'Account Ready',
        tone: 'emerald',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOwnedCourse = async (courseId: string) => {
    try {
      await deleteCourseFromFirestore(courseId);
      setConfirmDeleteId(null);
      await refreshUserData();
      await refreshCatalog();
      showToast('Course deleted permanently.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete course.', 'error');
    }
  };

  const initials = (profile?.fullName || firebaseUser?.displayName || 'S')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-8">
      {/* Brochure-inspired Profile Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-[#520380] text-white shadow-sm">
        <div className="pointer-events-none absolute -top-24 -right-14 h-72 w-72 rounded-full bg-[#E8A322]" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full border border-white/25" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              {profile?.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.fullName}
                  className="h-24 w-24 rounded-full object-cover border-4 border-[#FFB025] bg-white shadow-lg"
                />
              ) : (
                <div className="h-24 w-24 rounded-full bg-[#E8A322] text-[#520380] border-4 border-white flex items-center justify-center font-display text-3xl font-bold shadow-lg">
                  {initials}
                </div>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-white text-[#520380] shadow-md flex items-center justify-center hover:bg-[#FFB025] transition-colors"
                title="Upload or change profile picture"
              >
                {uploadingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              </button>
            </div>
            <div>
              <span className="inline-block rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#FFB025]">
                {profile?.role || 'student'} · CEFR {profile?.cefrLevel || 'Unassessed'}
              </span>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
                {profile?.fullName || 'SACE Student'}
              </h1>
              <p className="text-sm text-white/85">{profile?.email || firebaseUser?.email}</p>
              {profile?.country && (
                <p className="text-xs text-white/75 mt-0.5">{profile.country}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingCourse(null);
                setPublishOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8A322] px-4 py-2.5 text-xs font-bold text-[#1C1524] hover:bg-[#FFB025] shadow-md"
            >
              <Upload className="h-3.5 w-3.5" />
              Publish New Course
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white hover:text-[#520380] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
        <div className="h-[5px] w-full bg-[#E8A322]" />
      </div>

      {/* Achievement stats strip — Brochure Dual Rule Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Enrolled Courses', value: enrollments.length },
          { label: 'Published Courses', value: ownedCourses.length },
          { label: 'Practice & Mocks', value: practiceSessions.length + mockAttempts.length },
          { label: 'Digital Certificates', value: certificates.length },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-[#E4DCEB] bg-white p-5 relative overflow-hidden shadow-xs">
            <div className="absolute top-0 inset-x-0 flex flex-col">
              <div className="h-[3px] bg-[#E8A322]" />
              <div className="h-[4px] bg-[#520380]" />
            </div>
            <div className="pt-1 text-xs font-semibold uppercase tracking-wide text-[#5C5366]">{s.label}</div>
            <div className="mt-1.5 font-display text-3xl font-bold text-[#520380] tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>

      {/* Full Editable Personal Details & Onboarding Preferences */}
      <section className="space-y-4">
        <SaceSectionHeading
          title="Your Personal Details & Study Profile"
          subtitle="All details you provided during registration and onboarding. Update them anytime."
        />
        <form onSubmit={handleSave} className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Email Address</label>
              <input disabled value={profile?.email || firebaseUser?.email || ''} className="w-full rounded-lg border border-[#E7E3EC] bg-[#FAF9FC] px-3 py-2 text-sm text-[#5C5366]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Mobile Number</label>
              <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+61 4..." className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Country / Location</label>
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Australia / India" className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Exam Interest</label>
              <select value={examInterest} onChange={(e) => setExamInterest(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2 text-sm">
                <option value="General English">General English</option>
                <option value="IELTS">IELTS</option>
                <option value="PTE">PTE</option>
                <option value="Both">Both (IELTS &amp; PTE)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Daily Study Target (mins)</label>
              <input type="number" min={10} max={360} value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Preferred Schedule</label>
              <input value={preferredSchedule} onChange={(e) => setPreferredSchedule(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Preferred Format</label>
              <input value={preferredFormat} onChange={(e) => setPreferredFormat(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Target Outcome</label>
              <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. IELTS Band 7.0" className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">About Me / Bio</label>
              <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Share your background, studies, or teaching experience..." className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm focus:border-[#520380] focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Learning Goals</label>
              <textarea rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Describe what you want to achieve with SACE..." className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm focus:border-[#520380] focus:outline-none" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E3EC]">
            <div className="text-xs text-[#5C5366] inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#520380]" />
              Onboarding: <strong>{profile?.onboardingCompleted ? 'Completed' : 'Pending'}</strong> · Assessment: <strong>{profile?.assessmentCompleted ? 'Completed' : 'Pending'}</strong>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Digital Certificates Section with Download PDF */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SaceSectionHeading
            title="My Digital Certificates"
            subtitle="Download high-resolution PDF certificates or verify their unique credential ID online."
          />
          <button
            type="button"
            onClick={() => navigate({ view: 'dashboard', tab: 'certificates' })}
            className="text-xs font-semibold text-[#520380] hover:underline"
          >
            Open Full Certificates View →
          </button>
        </div>

        {certificates.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E3EC] bg-white p-8 text-center">
            <Award className="h-9 w-9 text-[#FFB025] mx-auto" />
            <p className="mt-2 font-display text-base font-semibold text-[#1C1524]">No digital certificates issued yet</p>
            <p className="mt-1 text-xs text-[#5C5366]">
              Complete an English assessment, IELTS/PTE mock exam, or enrolled course to unlock downloadable PDF certificates.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => navigate({ view: 'assessment' })}
                className="rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
              >
                Take Assessment
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'dashboard', tab: 'exams' })}
                className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#520380]"
              >
                Attempt Mock Exam
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.certificateId}
                className="rounded-2xl border border-[#E7E3EC] bg-white overflow-hidden shadow-xs"
              >
                <div className="bg-[#520380] px-5 py-3 text-white flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#FFB025]">
                    {cert.type.replace('_', ' ')} Certificate
                  </span>
                  <span className="font-mono text-[10px] text-white/80">{cert.certificateId}</span>
                </div>
                <div className="h-[3px] bg-[#E8A322]" />
                <div className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-display text-base font-bold text-[#1C1524]">{cert.title}</h3>
                      <p className="text-xs text-[#5C5366]">{cert.scoreSummary}</p>
                      <p className="text-[11px] text-[#5C5366]">Issued {cert.issueDate} · {cert.signatory}</p>
                    </div>
                    <SaceCricosEmblem className="h-12 w-auto object-contain shrink-0" />
                  </div>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={downloadingCertId === cert.certificateId}
                      onClick={async () => {
                        setDownloadingCertId(cert.certificateId);
                        try {
                          await downloadCertificatePdf(cert);
                          showToast('Certificate PDF downloaded!', 'success');
                        } finally {
                          setDownloadingCertId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
                    >
                      {downloadingCertId === cert.certificateId ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ view: 'verify-cert', certId: cert.certificateId })}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3EC] px-3 py-2 text-xs font-semibold text-[#520380] hover:bg-[#F6F0FA]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Verify Online
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Your Courses Section: Enrolled + Published with Edit/Delete + Publish New Course */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SaceSectionHeading
            title="Your Courses"
            subtitle="All programmes you have enrolled in and any courses you have published or submitted for approval."
          />
          <button
            type="button"
            onClick={() => {
              setEditingCourse(null);
              setPublishOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#3B025C]"
          >
            <Plus className="h-4 w-4" />
            Publish New Course
          </button>
        </div>

        {/* Enrolled courses */}
        <div className="space-y-3">
          <h3 className="font-display text-base font-bold text-[#1C1524]">
            Enrolled Courses ({enrollments.length})
          </h3>
          {enrollments.length === 0 ? (
            <div className="rounded-xl border border-[#E7E3EC] bg-white p-6 text-sm text-[#5C5366] flex flex-wrap items-center justify-between gap-3">
              <span>You are not enrolled in any courses yet.</span>
              <button
                type="button"
                onClick={() => navigate({ view: 'courses' })}
                className="rounded-lg bg-[#F6F0FA] px-4 py-2 text-xs font-semibold text-[#520380]"
              >
                Explore Course Catalogue
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {enrollments.map((enr) => {
                const course = courses.find((c) => c.courseId === enr.courseId);
                const isActive = enr.paymentStatus === 'free' || enr.paymentStatus === 'verified';
                const isRejected = enr.paymentStatus === 'rejected';
                return (
                  <div key={enr.enrollmentId} className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-bold text-[#1C1524] truncate">{enr.courseTitle}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`rounded-md px-2 py-0.5 font-semibold ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : isRejected
                                ? 'bg-red-50 text-red-700'
                                : 'bg-[#FFF8E6] text-[#8A5A00]'
                            }`}
                          >
                            {isActive
                              ? 'Active'
                              : isRejected
                              ? 'Payment Rejected'
                              : 'Pending Proof Review'}
                          </span>
                          <span className="text-[#5C5366] tabular-nums">
                            {enr.completedCount}/{enr.totalLessons} lessons ({enr.progressPct}%)
                          </span>
                        </div>
                      </div>
                      {isActive && (
                        <ProgressRing pct={enr.progressPct} size={46} strokeWidth={4} />
                      )}
                    </div>
                    {isRejected && enr.rejectionReason && (
                      <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700 flex items-start gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>{enr.rejectionReason}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {isActive ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate({
                              view: 'dashboard',
                              tab: 'player',
                              courseId: enr.courseId,
                              lessonId: course?.modules?.[0]?.lessons?.[0]?.id,
                            })
                          }
                          className="rounded-lg bg-[#520380] px-3.5 py-1.5 text-xs font-semibold text-white"
                        >
                          Continue Learning
                        </button>
                      ) : (
                        course && (
                          <button
                            type="button"
                            onClick={() => setResubmitData({ course, enrollment: enr })}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FFB025] px-3.5 py-1.5 text-xs font-bold text-[#1C1524]"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            {isRejected ? 'Resubmit Payment Proof' : 'View / Update Proof'}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'course-detail', courseId: enr.courseId })}
                        className="rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs font-semibold text-[#5C5366]"
                      >
                        Course Page
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Published courses */}
        <div className="space-y-3 pt-2">
          <h3 className="font-display text-base font-bold text-[#1C1524]">
            Courses You Published ({ownedCourses.length})
          </h3>
          {ownedCourses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#520380]/30 bg-[#FAF9FC] p-7 text-center space-y-2">
              <p className="text-sm font-medium text-[#1C1524]">You haven't published a course yet.</p>
              <p className="text-xs text-[#5C5366]">
                Share your English expertise with SACE students — add syllabus materials, resources, and a start date &amp; time for admin review.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingCourse(null);
                  setPublishOpen(true);
                }}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#FFB025] px-4 py-2 text-xs font-bold text-[#1C1524]"
              >
                <Upload className="h-3.5 w-3.5" />
                Publish Your Course
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ownedCourses.map((c) => {
                const statusColor =
                  c.approvalStatus === 'approved'
                    ? 'bg-emerald-50 text-emerald-700'
                    : c.approvalStatus === 'rejected'
                    ? 'bg-red-50 text-red-700'
                    : c.approvalStatus === 'pending'
                    ? 'bg-[#FFF8E6] text-[#8A5A00]'
                    : 'bg-[#F6F0FA] text-[#520380]';
                return (
                  <div key={c.courseId} className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-bold text-[#1C1524] truncate">{c.title}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`rounded-md px-2 py-0.5 font-semibold capitalize ${statusColor}`}>
                            {c.approvalStatus === 'pending' ? 'Pending Admin Approval' : c.approvalStatus}
                          </span>
                          <span className="text-[#5C5366]">
                            {c.isFree ? 'Free' : `AUD $${c.priceAud}`}
                          </span>
                          <span className="text-[#5C5366]">
                            {c.materials?.length || 0} material(s)
                          </span>
                        </div>
                      </div>
                    </div>

                    {(c.scheduleDate || c.scheduleTime) && (
                      <div className="text-xs text-[#5C5366] flex flex-wrap items-center gap-3">
                        {c.scheduleDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-[#520380]" /> {c.scheduleDate}
                          </span>
                        )}
                        {c.scheduleTime && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#FFB025]" /> {c.scheduleTime} {c.scheduleTimezone || ''}
                          </span>
                        )}
                      </div>
                    )}

                    {c.approvalStatus === 'rejected' && c.rejectionNote && (
                      <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                        <strong>Admin note:</strong> {c.rejectionNote}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E7E3EC]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCourse(c);
                          setPublishOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F6F0FA] px-3 py-1.5 text-xs font-semibold text-[#520380] hover:bg-[#520380] hover:text-white transition-colors"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      {confirmDeleteId === c.courseId ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteOwnedCourse(c.courseId)}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#E7E3EC] px-2.5 py-1.5 text-xs text-[#5C5366]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(c.courseId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {publishOpen && (
        <PublishCourseModal
          editingCourse={editingCourse}
          onClose={() => {
            setPublishOpen(false);
            setEditingCourse(null);
          }}
          onSaved={async () => {
            await refreshUserData();
            await refreshCatalog();
          }}
        />
      )}

      {resubmitData && (
        <QrPaymentModal
          course={resubmitData.course}
          existingEnrollment={resubmitData.enrollment}
          onClose={() => setResubmitData(null)}
          onSubmitted={async () => {
            await refreshUserData();
          }}
        />
      )}
    </div>
  );
};
