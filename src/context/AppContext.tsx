import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  ADMIN_EMAIL,
  testFirestoreConnection,
  signOutUser,
} from '../lib/firebase';
import {
  fetchUserProfile,
  createOrEnsureUserProfile,
  fetchApprovedCourses,
  fetchApprovedTrainers,
  fetchTrainerOwnedCourses,
  fetchUserEnrollments,
  fetchUserLessonProgress,
  fetchPlannerTasks,
  fetchUserAssessments,
  fetchPracticeSessions,
  fetchMockAttempts,
  fetchUserCertificates,
  saveAssessmentResult,
  createPlannerTask,
  alignTasksWithEnrolledCourse,
  logUserActivity,
} from '../lib/store';
import { INITIAL_COURSES, SACE_TRAINERS } from '../data/catalog';
import { generateStarterPlannerTasks } from '../data/assessments';
import type {
  AppRoute,
  UserProfile,
  Course,
  TrainerProfile,
  Enrollment,
  LessonProgressRecord,
  PlannerTask,
  AssessmentResult,
  PracticeSession,
  MockExamAttempt,
  CertificateRecord,
  AchievementPayload,
} from '../types';

const PENDING_ASSESSMENT_KEY = 'sace_pending_assessment_v1';

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isTrainer: boolean;
  courses: Course[];
  ownedCourses: Course[];
  trainers: TrainerProfile[];
  enrollments: Enrollment[];
  lessonProgress: LessonProgressRecord[];
  plannerTasks: PlannerTask[];
  assessments: AssessmentResult[];
  practiceSessions: PracticeSession[];
  mockAttempts: MockExamAttempt[];
  certificates: CertificateRecord[];
  pendingAssessment: AssessmentResult | null;
  setPendingAssessment: (res: AssessmentResult | null) => void;
  refreshUserData: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  syncCourseTasks: () => Promise<number>;
  logout: () => Promise<void>;
  toast: { message: string; tone: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  dismissToast: () => void;
  achievement: AchievementPayload | null;
  triggerAchievement: (payload: AchievementPayload) => void;
  dismissAchievement: () => void;
  seedStarterPlannerForUser: (uid: string, examInterest?: string, cefrLevel?: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadStoredAssessment(): AssessmentResult | null {
  try {
    const raw = localStorage.getItem(PENDING_ASSESSMENT_KEY);
    return raw ? (JSON.parse(raw) as AssessmentResult) : null;
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    const verify = params.get('verify');
    if (verify) return { view: 'verify-cert', certId: verify };
    return { view: 'home' };
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [ownedCourses, setOwnedCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>(SACE_TRAINERS);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgressRecord[]>([]);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [assessments, setAssessments] = useState<AssessmentResult[]>([]);
  const [practiceSessions, setPracticeSessions] = useState<PracticeSession[]>([]);
  const [mockAttempts, setMockAttempts] = useState<MockExamAttempt[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [pendingAssessment, setPendingAssessmentState] = useState<AssessmentResult | null>(
    loadStoredAssessment
  );
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'info' | 'error';
  } | null>(null);
  const [achievement, setAchievement] = useState<AchievementPayload | null>(null);
  const lastLoggedKeyRef = useRef<string>('');

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'error' = 'info') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 4200);
    },
    []
  );

  const triggerAchievement = useCallback((payload: AchievementPayload) => {
    setAchievement(payload);
  }, []);

  const setPendingAssessment = useCallback((res: AssessmentResult | null) => {
    setPendingAssessmentState(res);
    try {
      if (res) localStorage.setItem(PENDING_ASSESSMENT_KEY, JSON.stringify(res));
      else localStorage.removeItem(PENDING_ASSESSMENT_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Lightweight LMS monitoring activity log for signed-in users
    const u = auth.currentUser;
    if (u) {
      const key =
        next.view === 'dashboard'
          ? `dash:${next.tab}:${next.courseId || ''}:${next.lessonId || ''}`
          : next.view === 'course-detail'
          ? `course:${next.courseId}`
          : next.view;
      if (key !== lastLoggedKeyRef.current && next.view !== 'home') {
        lastLoggedKeyRef.current = key;
        let action = '';
        let category: Parameters<typeof logUserActivity>[0]['category'] = 'navigation';
        let details = `Visited ${next.view}`;
        let targetId = '';
        if (next.view === 'course-detail') {
          action = 'Viewed Course Details';
          category = 'course';
          details = `Opened course details (${next.courseId})`;
          targetId = next.courseId;
        } else if (next.view === 'dashboard') {
          if (next.tab === 'player') {
            action = 'Opened Lesson Player';
            category = 'lesson';
            details = `Viewing lesson ${next.lessonId || ''} in course ${next.courseId || ''}`;
            targetId = next.courseId || '';
          } else if (next.tab === 'practice') {
            action = 'Opened Practice Lab';
            category = 'practice';
            details = `Opened Practice Lab${next.practiceModule ? ` (${next.practiceModule})` : ''}`;
          } else if (next.tab === 'exams') {
            action = 'Visited Mock Exam Centre';
            category = 'exam';
            details = 'Opened IELTS & PTE Mock Examination Centre';
          } else {
            action = `Visited Dashboard (${next.tab})`;
            details = `Opened student dashboard tab: ${next.tab}`;
          }
        } else if (next.view === 'assessment') {
          action = 'Opened Proficiency Assessment';
          category = 'assessment';
          details = 'Started or viewed the 6-skill placement assessment';
        } else if (next.view === 'courses') {
          action = 'Browsed Course Catalogue';
          category = 'course';
          details = 'Viewed the SACE & approved trainer courses catalogue';
        }
        if (action) {
          logUserActivity({
            userId: u.uid,
            userName: u.displayName || undefined,
            userEmail: u.email || undefined,
            action,
            category,
            details,
            targetId: targetId || undefined,
          });
        }
      }
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [dbCourses, dbTrainers] = await Promise.all([
      fetchApprovedCourses(),
      fetchApprovedTrainers(),
    ]);
    if (dbCourses.length > 0) {
      const merged = [...dbCourses];
      for (const c of INITIAL_COURSES) {
        if (!merged.some((m) => m.courseId === c.courseId)) merged.push(c);
      }
      setCourses(merged);
    } else {
      setCourses(INITIAL_COURSES);
    }
    if (dbTrainers.length > 0) {
      const mergedT = [...dbTrainers];
      for (const t of SACE_TRAINERS) {
        if (!mergedT.some((m) => m.trainerId === t.trainerId)) mergedT.push(t);
      }
      setTrainers(mergedT);
    } else {
      setTrainers(SACE_TRAINERS);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    const u = auth.currentUser;
    if (!u) return;
    try {
      const [prof, enr, prog, tasks, asm, prac, mock, certs, owned] = await Promise.all([
        fetchUserProfile(u.uid),
        fetchUserEnrollments(u.uid),
        fetchUserLessonProgress(u.uid),
        fetchPlannerTasks(u.uid),
        fetchUserAssessments(u.uid),
        fetchPracticeSessions(u.uid),
        fetchMockAttempts(u.uid),
        fetchUserCertificates(u.uid),
        fetchTrainerOwnedCourses(u.uid).catch(() => [] as Course[]),
      ]);
      if (prof) setProfile(prof);
      setEnrollments(enr);
      setLessonProgress(prog);
      setPlannerTasks(tasks);
      setAssessments(asm);
      setPracticeSessions(prac);
      setMockAttempts(mock);
      setCertificates(certs);
      setOwnedCourses(owned);
    } catch (err) {
      console.error('Error refreshing user data:', err);
    }
  }, []);

  const syncCourseTasks = useCallback(async () => {
    const u = auth.currentUser;
    if (!u) return 0;
    const activeEnrs = enrollments.filter(
      (e) => e.paymentStatus === 'free' || e.paymentStatus === 'verified'
    );
    let added = 0;
    for (const enr of activeEnrs) {
      const course = courses.find((c) => c.courseId === enr.courseId);
      if (!course) continue;
      const doneIds = new Set(
        lessonProgress
          .filter((p) => p.courseId === course.courseId && p.completed)
          .map((p) => p.lessonId)
      );
      added += await alignTasksWithEnrolledCourse(u.uid, course, plannerTasks, doneIds);
    }
    if (added > 0) await refreshUserData();
    return added;
  }, [enrollments, courses, lessonProgress, plannerTasks, refreshUserData]);

  const seedStarterPlannerForUser = useCallback(
    async (uid: string, examInterest?: string, cefrLevel?: string) => {
      const starter = generateStarterPlannerTasks(examInterest, cefrLevel);
      for (const t of starter) {
        await createPlannerTask(uid, {
          ...t,
          completed: false,
          source: 'auto',
        });
      }
    },
    []
  );

  useEffect(() => {
    testFirestoreConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const isAdminEmail =
            Boolean(user.emailVerified) &&
            user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
          const stored = loadStoredAssessment();
          const prof = await createOrEnsureUserProfile({
            uid: user.uid,
            fullName: user.displayName || user.email?.split('@')[0] || 'SACE Student',
            email: user.email || '',
            photoUrl: user.photoURL && user.photoURL.startsWith('https://') ? user.photoURL : undefined,
            cefrLevel: stored?.cefrLevel || 'Unassessed',
            isAdminEmail,
          });
          setProfile(prof);

          // Automatically link any pre-registration assessment to the newly signed-in account
          if (stored) {
            try {
              await saveAssessmentResult(user.uid, stored);
              setPendingAssessment(null);
              showToast('Your assessment result has been linked to your account.', 'success');
            } catch {
              // ignore duplicate
            }
          }
          await refreshUserData();
        } catch (err) {
          console.error('Profile initialisation error:', err);
        }
      } else {
        setProfile(null);
        setEnrollments([]);
        setLessonProgress([]);
        setPlannerTasks([]);
        setAssessments([]);
        setPracticeSessions([]);
        setMockAttempts([]);
        setCertificates([]);
        setOwnedCourses([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [refreshUserData, setPendingAssessment, showToast]);

  const logout = useCallback(async () => {
    await signOutUser();
    navigate({ view: 'home' });
    showToast('You have been signed out.', 'info');
  }, [navigate, showToast]);

  const isSuperAdmin =
    Boolean(profile?.role === 'superadmin') ||
    (Boolean(firebaseUser?.emailVerified) &&
      firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  const isAdmin = isSuperAdmin || Boolean(profile?.role === 'admin');
  const isTrainer = Boolean(profile?.role === 'trainer') || isAdmin;

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        authReady,
        firebaseUser,
        profile,
        isAdmin,
        isSuperAdmin,
        isTrainer,
        courses,
        ownedCourses,
        trainers,
        enrollments,
        lessonProgress,
        plannerTasks,
        assessments,
        practiceSessions,
        mockAttempts,
        certificates,
        pendingAssessment,
        setPendingAssessment,
        refreshUserData,
        refreshCatalog,
        syncCourseTasks,
        logout,
        toast,
        showToast,
        dismissToast: () => setToast(null),
        achievement,
        triggerAchievement,
        dismissAchievement: () => setAchievement(null),
        seedStarterPlannerForUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
