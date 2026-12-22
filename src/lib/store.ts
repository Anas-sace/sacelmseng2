import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  makeSafeId,
  makeCertificateId,
} from './firebase';
import type {
  UserProfile,
  TrainerProfile,
  Course,
  CourseMaterial,
  Enrollment,
  LessonProgressRecord,
  PlannerTask,
  AssessmentResult,
  PracticeSession,
  MockExamAttempt,
  AssignmentSubmission,
  CertificateRecord,
  ContactMessage,
  AuditLog,
  UserActivityLog,
  PaymentSettings,
} from '../types';
import { INITIAL_COURSES, SACE_TRAINERS } from '../data/catalog';

function parseCourseDoc(raw: Record<string, unknown>): Course {
  let modules = Array.isArray(raw.modules) ? raw.modules : [];
  if (typeof raw.curriculumJson === 'string' && raw.curriculumJson.trim()) {
    try {
      const parsed = JSON.parse(raw.curriculumJson);
      if (Array.isArray(parsed)) modules = parsed;
    } catch {
      // keep existing modules
    }
  }
  let materials: CourseMaterial[] = Array.isArray(raw.materials) ? (raw.materials as CourseMaterial[]) : [];
  if (typeof raw.materialsJson === 'string' && raw.materialsJson.trim()) {
    try {
      const parsed = JSON.parse(raw.materialsJson);
      if (Array.isArray(parsed)) materials = parsed;
    } catch {
      // keep empty materials
    }
  }
  return {
    ...(raw as unknown as Course),
    modules,
    materials,
  };
}

// ─── User Profile ──────────────────────────────────────────────────────────
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOrEnsureUserProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  mobile?: string;
  photoUrl?: string;
  cefrLevel?: UserProfile['cefrLevel'];
  isAdminEmail?: boolean;
}): Promise<UserProfile> {
  const existing = await fetchUserProfile(params.uid);
  if (existing) return existing;
  const path = `users/${params.uid}`;
  const docData: Record<string, unknown> = {
    uid: params.uid,
    fullName: params.fullName.slice(0, 120) || 'SACE Student',
    email: params.email.slice(0, 160),
    role: params.isAdminEmail ? 'superadmin' : 'student',
    cefrLevel: params.cefrLevel || 'Unassessed',
    onboardingCompleted: false,
    assessmentCompleted: false,
    lastActiveAt: new Date().toISOString(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.mobile) docData.mobile = params.mobile.slice(0, 32);
  if (params.photoUrl && params.photoUrl.length <= 240000) docData.photoUrl = params.photoUrl;
  try {
    await setDoc(doc(db, 'users', params.uid), docData);
    return (await fetchUserProfile(params.uid)) || (docData as unknown as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'fullName'
      | 'mobile'
      | 'photoUrl'
      | 'bio'
      | 'country'
      | 'cefrLevel'
      | 'onboardingCompleted'
      | 'assessmentCompleted'
      | 'learningGoals'
      | 'targetOutcome'
      | 'examInterest'
      | 'preferredSchedule'
      | 'preferredFormat'
      | 'dailyMinutes'
      | 'lastActiveAt'
    >
  >
) {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  Object.entries(updates).forEach(([k, v]) => {
    if (v !== undefined) clean[k] = v;
  });
  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminSetUserRole(uid: string, role: UserProfile['role'], actorUid: string) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() });
    if (role === 'admin' || role === 'superadmin') {
      await setDoc(doc(db, 'admins', uid), { grantedBy: actorUid, role, updatedAt: serverTimestamp() });
    } else {
      await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
    }
    await writeAuditLog(actorUid, 'update_user_role', uid, `Set user role to ${role}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ─── Courses & Trainers ────────────────────────────────────────────────────
export async function fetchApprovedCourses(): Promise<Course[]> {
  try {
    const q = query(collection(db, 'courses'), where('approvalStatus', '==', 'approved'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parseCourseDoc(d.data() as Record<string, unknown>));
  } catch (err) {
    console.warn('Could not load Firestore courses, using institutional catalog:', err);
    return [];
  }
}

export async function fetchAllCoursesForAdmin(): Promise<Course[]> {
  const path = 'courses';
  try {
    const snap = await getDocs(query(collection(db, 'courses'), limit(120)));
    return snap.docs.map((d) => parseCourseDoc(d.data() as Record<string, unknown>));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchTrainerOwnedCourses(ownerUid: string): Promise<Course[]> {
  const path = 'courses';
  try {
    const snap = await getDocs(
      query(collection(db, 'courses'), where('ownerUid', '==', ownerUid), limit(50))
    );
    return snap.docs.map((d) => parseCourseDoc(d.data() as Record<string, unknown>));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCourseToFirestore(
  course: Omit<Course, 'createdAt' | 'updatedAt'>,
  isNew: boolean
) {
  const path = `courses/${course.courseId}`;
  const curriculumJson = JSON.stringify(course.modules || []).slice(0, 19500);
  const materialsJson = JSON.stringify(course.materials || []).slice(0, 15500);
  const payload: Record<string, unknown> = {
    courseId: course.courseId,
    title: course.title.slice(0, 140),
    subtitle: (course.subtitle || '').slice(0, 220),
    description: course.description.slice(0, 2000),
    source: course.source,
    ownerUid: course.ownerUid,
    trainerName: course.trainerName.slice(0, 120),
    category: (course.category || 'General English').slice(0, 80),
    level: course.level.slice(0, 40),
    durationWeeks: Number(course.durationWeeks) || 4,
    lessonCount: Math.max(1, Number(course.lessonCount) || 1),
    priceAud: Math.max(0, Number(course.priceAud) || 0),
    isFree: Number(course.priceAud) <= 0,
    thumbnailUrl: (course.thumbnailUrl || '').slice(0, 600),
    approvalStatus: course.approvalStatus,
    completionThresholdPct: Number(course.completionThresholdPct) || 80,
    outcomes: (course.outcomes || '').slice(0, 1200),
    scheduleDate: (course.scheduleDate || '').slice(0, 40),
    scheduleTime: (course.scheduleTime || '').slice(0, 40),
    scheduleTimezone: (course.scheduleTimezone || 'ACST (Adelaide)').slice(0, 60),
    materialsJson,
    curriculumJson,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'courses', course.courseId), payload);
    } else {
      await updateDoc(doc(db, 'courses', course.courseId), {
        title: payload.title,
        subtitle: payload.subtitle,
        description: payload.description,
        category: payload.category,
        level: payload.level,
        durationWeeks: payload.durationWeeks,
        lessonCount: payload.lessonCount,
        priceAud: payload.priceAud,
        isFree: payload.isFree,
        thumbnailUrl: payload.thumbnailUrl,
        approvalStatus: payload.approvalStatus,
        outcomes: payload.outcomes,
        scheduleDate: payload.scheduleDate,
        scheduleTime: payload.scheduleTime,
        scheduleTimezone: payload.scheduleTimezone,
        materialsJson: payload.materialsJson,
        curriculumJson: payload.curriculumJson,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCourseFromFirestore(courseId: string) {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminSetCourseApproval(
  courseId: string,
  approvalStatus: Course['approvalStatus'],
  actorUid: string,
  rejectionNote?: string
) {
  const path = `courses/${courseId}`;
  try {
    const upd: Record<string, unknown> = {
      approvalStatus,
      updatedAt: serverTimestamp(),
    };
    if (rejectionNote !== undefined) upd.rejectionNote = rejectionNote.slice(0, 600);
    await updateDoc(doc(db, 'courses', courseId), upd);
    await writeAuditLog(
      actorUid,
      'course_approval',
      courseId,
      `Set status to ${approvalStatus}${rejectionNote ? `: ${rejectionNote}` : ''}`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchApprovedTrainers(): Promise<TrainerProfile[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'trainerProfiles'), where('verificationStatus', '==', 'approved'), limit(50))
    );
    return snap.docs.map((d) => d.data() as TrainerProfile);
  } catch {
    return [];
  }
}

export async function fetchAllTrainersForAdmin(): Promise<TrainerProfile[]> {
  const path = 'trainerProfiles';
  try {
    const snap = await getDocs(query(collection(db, 'trainerProfiles'), limit(100)));
    return snap.docs.map((d) => d.data() as TrainerProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchMyTrainerProfile(ownerUid: string): Promise<TrainerProfile | null> {
  const path = 'trainerProfiles';
  try {
    const snap = await getDocs(
      query(collection(db, 'trainerProfiles'), where('ownerUid', '==', ownerUid), limit(5))
    );
    return snap.empty ? null : (snap.docs[0].data() as TrainerProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveTrainerProfile(
  profile: Omit<TrainerProfile, 'createdAt' | 'updatedAt'>,
  isNew: boolean
) {
  const path = `trainerProfiles/${profile.trainerId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'trainerProfiles', profile.trainerId), {
        trainerId: profile.trainerId,
        ownerUid: profile.ownerUid,
        displayName: profile.displayName.slice(0, 120),
        title: profile.title.slice(0, 120),
        bio: profile.bio.slice(0, 1200),
        specialties: (profile.specialties || '').slice(0, 240),
        experienceYears: Number(profile.experienceYears) || 0,
        qualifications: (profile.qualifications || '').slice(0, 240),
        verificationStatus: profile.verificationStatus,
        isInstitutional: profile.isInstitutional,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'trainerProfiles', profile.trainerId), {
        displayName: profile.displayName.slice(0, 120),
        title: profile.title.slice(0, 120),
        bio: profile.bio.slice(0, 1200),
        specialties: (profile.specialties || '').slice(0, 240),
        experienceYears: Number(profile.experienceYears) || 0,
        qualifications: (profile.qualifications || '').slice(0, 240),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminSetTrainerStatus(
  trainerId: string,
  verificationStatus: TrainerProfile['verificationStatus'],
  actorUid: string
) {
  const path = `trainerProfiles/${trainerId}`;
  try {
    await updateDoc(doc(db, 'trainerProfiles', trainerId), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      actorUid,
      'trainer_verification',
      trainerId,
      `Set trainer status to ${verificationStatus}`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function publishStarterCatalogToFirestore(adminUid: string) {
  for (const trainer of SACE_TRAINERS) {
    await setDoc(doc(db, 'trainerProfiles', trainer.trainerId), {
      trainerId: trainer.trainerId,
      ownerUid: trainer.isInstitutional ? adminUid : trainer.ownerUid,
      displayName: trainer.displayName,
      title: trainer.title,
      bio: trainer.bio,
      specialties: trainer.specialties || '',
      experienceYears: trainer.experienceYears || 0,
      qualifications: trainer.qualifications || '',
      verificationStatus: trainer.verificationStatus,
      isInstitutional: trainer.isInstitutional,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const course of INITIAL_COURSES) {
    await setDoc(doc(db, 'courses', course.courseId), {
      courseId: course.courseId,
      title: course.title,
      subtitle: course.subtitle || '',
      description: course.description,
      source: course.source,
      ownerUid: course.source === 'sace' ? adminUid : course.ownerUid,
      trainerName: course.trainerName,
      category: course.category || 'General English',
      level: course.level,
      durationWeeks: course.durationWeeks,
      lessonCount: course.lessonCount,
      priceAud: course.priceAud,
      isFree: course.isFree,
      thumbnailUrl: course.thumbnailUrl || '',
      approvalStatus: course.approvalStatus,
      completionThresholdPct: course.completionThresholdPct || 80,
      outcomes: course.outcomes || '',
      curriculumJson: JSON.stringify(course.modules || []).slice(0, 19500),
      materialsJson: JSON.stringify(course.materials || []).slice(0, 15500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await writeAuditLog(
    adminUid,
    'publish_starter_catalog',
    'catalog',
    `Published ${SACE_TRAINERS.length} trainers and ${INITIAL_COURSES.length} courses`
  );
}

// ─── Enrolments, QR Payment Proofs & Progress ──────────────────────────────
export async function fetchUserEnrollments(userId: string): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const snap = await getDocs(
      query(collection(db, 'enrollments'), where('userId', '==', userId), limit(50))
    );
    return snap.docs.map((d) => d.data() as Enrollment);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createEnrollment(params: {
  userId: string;
  userName?: string;
  userEmail?: string;
  course: Course;
  paymentStatus: Enrollment['paymentStatus'];
  paymentMethod?: Enrollment['paymentMethod'];
  paymentRef?: string;
  paymentProofUrl?: string;
  paymentProofNote?: string;
}): Promise<Enrollment> {
  const enrollmentId = `${params.userId}_${params.course.courseId}`.slice(0, 128);
  const path = `enrollments/${enrollmentId}`;
  const docData: Record<string, unknown> = {
    enrollmentId,
    userId: params.userId,
    courseId: params.course.courseId,
    courseTitle: params.course.title.slice(0, 140),
    paymentStatus: params.paymentStatus,
    paymentMethod: params.paymentMethod || (params.course.isFree ? 'free' : 'qr_proof'),
    amountAud: params.course.isFree ? 0 : params.course.priceAud,
    progressPct: 0,
    completedCount: 0,
    totalLessons: Math.max(1, params.course.lessonCount),
    status: 'active',
    enrolledAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.userName) docData.userName = params.userName.slice(0, 120);
  if (params.userEmail) docData.userEmail = params.userEmail.slice(0, 160);
  if (params.paymentRef) docData.paymentRef = params.paymentRef.slice(0, 160);
  if (params.paymentProofUrl) {
    docData.paymentProofUrl = params.paymentProofUrl.slice(0, 559000);
    docData.paymentSubmittedAt = new Date().toISOString();
  }
  if (params.paymentProofNote) docData.paymentProofNote = params.paymentProofNote.slice(0, 500);

  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), docData);
    return docData as unknown as Enrollment;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitPaymentProofForEnrollment(params: {
  enrollmentId: string;
  paymentRef: string;
  paymentProofUrl: string;
  paymentProofNote?: string;
  userName?: string;
  userEmail?: string;
}) {
  const path = `enrollments/${params.enrollmentId}`;
  const upd: Record<string, unknown> = {
    paymentStatus: 'pending_payment',
    paymentMethod: 'qr_proof',
    paymentRef: params.paymentRef.slice(0, 160),
    paymentProofUrl: params.paymentProofUrl.slice(0, 559000),
    paymentProofNote: (params.paymentProofNote || '').slice(0, 500),
    paymentSubmittedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  };
  if (params.userName) upd.userName = params.userName.slice(0, 120);
  if (params.userEmail) upd.userEmail = params.userEmail.slice(0, 160);
  try {
    await updateDoc(doc(db, 'enrollments', params.enrollmentId), upd);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminReviewEnrollmentPayment(params: {
  enrollment: Enrollment;
  decision: 'verified' | 'rejected';
  actorUid: string;
  rejectionReason?: string;
  course?: Course;
}) {
  const path = `enrollments/${params.enrollment.enrollmentId}`;
  try {
    const upd: Record<string, unknown> = {
      paymentStatus: params.decision,
      updatedAt: serverTimestamp(),
    };
    if (params.decision === 'rejected') {
      upd.rejectionReason = (params.rejectionReason || 'Payment proof could not be verified. Please resubmit.').slice(0, 500);
    } else {
      upd.rejectionReason = '';
    }
    await updateDoc(doc(db, 'enrollments', params.enrollment.enrollmentId), upd);
    await writeAuditLog(
      params.actorUid,
      `payment_${params.decision}`,
      params.enrollment.enrollmentId,
      `${params.decision === 'verified' ? 'Approved' : 'Rejected'} payment proof for ${params.enrollment.courseTitle} (${params.enrollment.userEmail || params.enrollment.userId})`
    );
    // Align today's learning task automatically on approval!
    if (params.decision === 'verified' && params.course) {
      await alignTasksWithEnrolledCourse(params.enrollment.userId, params.course, []).catch(() => {});
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateEnrollmentProgress(
  enrollmentId: string,
  completedCount: number,
  totalLessons: number,
  thresholdPct = 80
) {
  const pct = Math.min(100, Math.round((completedCount / Math.max(1, totalLessons)) * 100));
  const status = pct >= thresholdPct ? 'completed' : 'active';
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      progressPct: pct,
      completedCount,
      totalLessons,
      status,
      updatedAt: serverTimestamp(),
    });
    return { progressPct: pct, status };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchUserLessonProgress(userId: string): Promise<LessonProgressRecord[]> {
  const path = 'lessonProgress';
  try {
    const snap = await getDocs(
      query(collection(db, 'lessonProgress'), where('userId', '==', userId), limit(200))
    );
    return snap.docs.map((d) => d.data() as LessonProgressRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveLessonProgress(params: {
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  quizScore?: number;
  classworkResponse?: string;
  notes?: string;
  exists?: boolean;
}) {
  const progressId = `${params.userId}_${params.courseId}_${params.lessonId}`.slice(0, 175);
  const path = `lessonProgress/${progressId}`;
  const data: Record<string, unknown> = {
    progressId,
    userId: params.userId,
    courseId: params.courseId,
    lessonId: params.lessonId,
    completed: params.completed,
    updatedAt: serverTimestamp(),
  };
  if (params.quizScore !== undefined) data.quizScore = params.quizScore;
  if (params.classworkResponse !== undefined) {
    data.classworkResponse = params.classworkResponse.slice(0, 4000);
  }
  if (params.notes !== undefined) data.notes = params.notes.slice(0, 4000);
  try {
    if (params.exists) {
      const upd: Record<string, unknown> = {
        completed: params.completed,
        updatedAt: serverTimestamp(),
      };
      if (params.quizScore !== undefined) upd.quizScore = params.quizScore;
      if (params.classworkResponse !== undefined) upd.classworkResponse = data.classworkResponse;
      if (params.notes !== undefined) upd.notes = data.notes;
      await updateDoc(doc(db, 'lessonProgress', progressId), upd);
    } else {
      await setDoc(doc(db, 'lessonProgress', progressId), data);
    }
    return progressId;
  } catch (err) {
    handleFirestoreError(err, params.exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// ─── Daily Planner ─────────────────────────────────────────────────────────
export async function fetchPlannerTasks(userId: string): Promise<PlannerTask[]> {
  const path = 'plannerTasks';
  try {
    const snap = await getDocs(
      query(collection(db, 'plannerTasks'), where('userId', '==', userId), limit(100))
    );
    return snap.docs.map((d) => d.data() as PlannerTask);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createPlannerTask(
  userId: string,
  task: Omit<PlannerTask, 'taskId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<PlannerTask> {
  const taskId = makeSafeId('task');
  const path = `plannerTasks/${taskId}`;
  const payload: Record<string, unknown> = {
    taskId,
    userId,
    title: task.title.slice(0, 180),
    category: task.category,
    dueDate: task.dueDate.slice(0, 20),
    durationMinutes: Math.min(480, Math.max(5, Number(task.durationMinutes) || 15)),
    completed: Boolean(task.completed),
    source: task.source,
    notes: (task.notes || '').slice(0, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (task.actionTarget) payload.actionTarget = task.actionTarget;
  if (task.actionCourseId) payload.actionCourseId = task.actionCourseId.slice(0, 128);
  if (task.actionLessonId) payload.actionLessonId = task.actionLessonId.slice(0, 128);
  if (task.actionModule) payload.actionModule = task.actionModule.slice(0, 60);
  try {
    await setDoc(doc(db, 'plannerTasks', taskId), payload);
    return payload as unknown as PlannerTask;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePlannerTask(
  taskId: string,
  updates: Partial<
    Pick<
      PlannerTask,
      | 'title'
      | 'category'
      | 'dueDate'
      | 'durationMinutes'
      | 'completed'
      | 'notes'
      | 'actionTarget'
      | 'actionCourseId'
      | 'actionLessonId'
      | 'actionModule'
    >
  >
) {
  const path = `plannerTasks/${taskId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  Object.entries(updates).forEach(([k, v]) => {
    if (v !== undefined) payload[k] = v;
  });
  try {
    await updateDoc(doc(db, 'plannerTasks', taskId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePlannerTask(taskId: string) {
  const path = `plannerTasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'plannerTasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Automatically creates today's aligned learning tasks for an enrolled course,
 * pointing directly to its upcoming uncompleted lessons.
 */
export async function alignTasksWithEnrolledCourse(
  userId: string,
  course: Course,
  existingTasks: PlannerTask[],
  completedLessonIds: Set<string> = new Set()
): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const addDays = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const lessons = (course.modules || []).flatMap((m) => m.lessons || []);
  const pendingLessons = lessons.filter((l) => !completedLessonIds.has(l.id)).slice(0, 2);
  let created = 0;

  for (let i = 0; i < pendingLessons.length; i++) {
    const lesson = pendingLessons[i];
    const alreadyExists = existingTasks.some(
      (t) =>
        t.actionCourseId === course.courseId &&
        t.actionLessonId === lesson.id &&
        !t.completed
    );
    if (alreadyExists) continue;
    await createPlannerTask(userId, {
      title: `${course.title}: ${lesson.title}`,
      category: 'Lesson',
      dueDate: i === 0 ? today : addDays(1),
      durationMinutes: lesson.durationMinutes || 20,
      completed: false,
      source: 'auto',
      notes: `Aligned with your enrolled course (${course.level}).`,
      actionTarget: 'player',
      actionCourseId: course.courseId,
      actionLessonId: lesson.id,
    });
    created += 1;
  }
  return created;
}

// ─── Assessments, Practice & Mock Exams ────────────────────────────────────
export async function fetchUserAssessments(userId: string): Promise<AssessmentResult[]> {
  const path = 'assessments';
  try {
    const snap = await getDocs(
      query(collection(db, 'assessments'), where('userId', '==', userId), limit(20))
    );
    return snap.docs.map((d) => d.data() as AssessmentResult);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveAssessmentResult(userId: string, result: AssessmentResult) {
  const assessmentId =
    result.assessmentId && /^[a-zA-Z0-9_-]+$/.test(result.assessmentId)
      ? result.assessmentId
      : makeSafeId('asm');
  const path = `assessments/${assessmentId}`;
  try {
    await setDoc(doc(db, 'assessments', assessmentId), {
      assessmentId,
      userId,
      overallPct: Math.round(result.overallPct),
      cefrLevel: result.cefrLevel,
      grammarPct: Math.round(result.grammarPct),
      vocabularyPct: Math.round(result.vocabularyPct),
      readingPct: Math.round(result.readingPct),
      listeningPct: Math.round(result.listeningPct),
      writingPct: Math.round(result.writingPct),
      speakingPct: Math.round(result.speakingPct),
      strengths: (result.strengths || '').slice(0, 1000),
      improvements: (result.improvements || '').slice(0, 1000),
      recommendation: (result.recommendation || '').slice(0, 1000),
      isAiEstimate: Boolean(result.isAiEstimate),
      createdAt: serverTimestamp(),
    });
    return assessmentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchPracticeSessions(userId: string): Promise<PracticeSession[]> {
  const path = 'practiceSessions';
  try {
    const snap = await getDocs(
      query(collection(db, 'practiceSessions'), where('userId', '==', userId), limit(50))
    );
    return snap.docs.map((d) => d.data() as PracticeSession);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function savePracticeSession(
  userId: string,
  session: Omit<PracticeSession, 'sessionId' | 'userId' | 'createdAt'>
) {
  const sessionId = makeSafeId('prac');
  const path = `practiceSessions/${sessionId}`;
  const payload: Record<string, unknown> = {
    sessionId,
    userId,
    module: session.module,
    promptTitle: session.promptTitle.slice(0, 180),
    scoreLabel: session.scoreLabel.slice(0, 80),
    isAiEstimate: session.isAiEstimate,
    createdAt: serverTimestamp(),
  };
  if (session.performancePct !== undefined) payload.performancePct = Math.round(session.performancePct);
  if (session.feedbackSummary) payload.feedbackSummary = session.feedbackSummary.slice(0, 2000);
  if (session.corrections) payload.corrections = session.corrections.slice(0, 2000);
  try {
    await setDoc(doc(db, 'practiceSessions', sessionId), payload);
    return payload as unknown as PracticeSession;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchMockAttempts(userId: string): Promise<MockExamAttempt[]> {
  const path = 'mockAttempts';
  try {
    const snap = await getDocs(
      query(collection(db, 'mockAttempts'), where('userId', '==', userId), limit(30))
    );
    return snap.docs.map((d) => d.data() as MockExamAttempt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveMockAttempt(
  userId: string,
  attempt: Omit<MockExamAttempt, 'attemptId' | 'userId' | 'createdAt' | 'isMockEstimate'>
) {
  const attemptId = makeSafeId('mock');
  const path = `mockAttempts/${attemptId}`;
  const payload: Record<string, unknown> = {
    attemptId,
    userId,
    examType: attempt.examType,
    difficulty: attempt.difficulty || 'Medium',
    testTitle: attempt.testTitle.slice(0, 140),
    overallScore: attempt.overallScore,
    listeningScore: attempt.listeningScore,
    readingScore: attempt.readingScore,
    writingScore: attempt.writingScore,
    speakingScore: attempt.speakingScore,
    feedbackSummary: (attempt.feedbackSummary || '').slice(0, 2500),
    strengths: (attempt.strengths || '').slice(0, 1000),
    improvements: (attempt.improvements || '').slice(0, 1000),
    isMockEstimate: true,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'mockAttempts', attemptId), payload);
    return payload as unknown as MockExamAttempt;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ─── Certificates ──────────────────────────────────────────────────────────
export async function fetchUserCertificates(userId: string): Promise<CertificateRecord[]> {
  const path = 'certificates';
  try {
    const snap = await getDocs(
      query(collection(db, 'certificates'), where('userId', '==', userId), limit(50))
    );
    return snap.docs.map((d) => d.data() as CertificateRecord);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCertificateById(certificateId: string): Promise<CertificateRecord | null> {
  const path = `certificates/${certificateId}`;
  if (!/^[a-zA-Z0-9_-]+$/.test(certificateId)) return null;
  try {
    const snap = await getDoc(doc(db, 'certificates', certificateId));
    return snap.exists() ? (snap.data() as CertificateRecord) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function issueCertificate(params: {
  userId: string;
  studentName: string;
  type: CertificateRecord['type'];
  title: string;
  detail: string;
  scoreSummary: string;
  isEstimate: boolean;
}): Promise<CertificateRecord> {
  const certificateId = makeCertificateId(params.type);
  const issueDate = new Date().toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const payload: Record<string, unknown> = {
    certificateId,
    userId: params.userId,
    studentName: params.studentName.slice(0, 120),
    type: params.type,
    title: params.title.slice(0, 180),
    detail: params.detail.slice(0, 300),
    scoreSummary: params.scoreSummary.slice(0, 160),
    issueDate,
    signatory: 'Dr Helen Gallagher, Director of Studies',
    isEstimate: params.isEstimate,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'certificates', certificateId), payload);
    return payload as unknown as CertificateRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `certificates/${certificateId}`);
  }
}

// ─── Payment Settings (QR Checkout Config) ─────────────────────────────────
export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  settingsId: 'default',
  accountName: 'South Australian College of English (SACE)',
  payId: 'accounts@sace.edu.au',
  bsb: '065-000',
  accountNumber: '1234 5678',
  upiId: 'sace.adelaide@upi',
  instructions:
    'Scan the QR code or transfer the exact course fee using your unique reference code. Upload a clear screenshot or receipt of your payment below. SACE Admin will review and unlock your course access promptly.',
};

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  try {
    const snap = await getDoc(doc(db, 'paymentSettings', 'default'));
    if (snap.exists()) return snap.data() as PaymentSettings;
  } catch {
    // fallback to defaults if not configured or signed out
  }
  return DEFAULT_PAYMENT_SETTINGS;
}

export async function savePaymentSettings(settings: Omit<PaymentSettings, 'updatedAt'>) {
  const path = 'paymentSettings/default';
  const payload: Record<string, unknown> = {
    settingsId: 'default',
    accountName: settings.accountName.slice(0, 120),
    payId: settings.payId.slice(0, 120),
    bsb: settings.bsb.slice(0, 30),
    accountNumber: settings.accountNumber.slice(0, 40),
    upiId: settings.upiId.slice(0, 120),
    instructions: settings.instructions.slice(0, 800),
    updatedAt: serverTimestamp(),
  };
  if (settings.customQrDataUrl) {
    payload.customQrDataUrl = settings.customQrDataUrl.slice(0, 439000);
  }
  try {
    await setDoc(doc(db, 'paymentSettings', 'default'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ─── Activity Monitoring Logs ──────────────────────────────────────────────
export async function logUserActivity(params: {
  userId: string;
  userName?: string;
  userEmail?: string;
  action: string;
  category: UserActivityLog['category'];
  details: string;
  targetId?: string;
}) {
  const logId = makeSafeId('act');
  try {
    const payload: Record<string, unknown> = {
      logId,
      userId: params.userId,
      action: params.action.slice(0, 120),
      category: params.category,
      details: params.details.slice(0, 500),
      timestampIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    };
    if (params.userName) payload.userName = params.userName.slice(0, 120);
    if (params.userEmail) payload.userEmail = params.userEmail.slice(0, 160);
    if (params.targetId) payload.targetId = params.targetId.slice(0, 160);
    await setDoc(doc(db, 'userActivityLogs', logId), payload);
  } catch {
    // Non-blocking monitoring log
  }
}

export async function fetchUserFullAnalyticsForAdmin(userId: string) {
  const [
    enrollmentsSnap,
    progressSnap,
    assessmentsSnap,
    practiceSnap,
    mockSnap,
    certsSnap,
    activitySnap,
    ownedCoursesSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'enrollments'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'lessonProgress'), where('userId', '==', userId), limit(150))),
    getDocs(query(collection(db, 'assessments'), where('userId', '==', userId), limit(20))),
    getDocs(query(collection(db, 'practiceSessions'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'mockAttempts'), where('userId', '==', userId), limit(30))),
    getDocs(query(collection(db, 'certificates'), where('userId', '==', userId), limit(50))),
    getDocs(query(collection(db, 'userActivityLogs'), where('userId', '==', userId), limit(80))),
    getDocs(query(collection(db, 'courses'), where('ownerUid', '==', userId), limit(40))),
  ]);

  const activities = activitySnap.docs
    .map((d) => d.data() as UserActivityLog)
    .sort((a, b) => (b.timestampIso || '').localeCompare(a.timestampIso || ''));

  return {
    enrollments: enrollmentsSnap.docs.map((d) => d.data() as Enrollment),
    lessonProgress: progressSnap.docs.map((d) => d.data() as LessonProgressRecord),
    assessments: assessmentsSnap.docs.map((d) => d.data() as AssessmentResult),
    practiceSessions: practiceSnap.docs.map((d) => d.data() as PracticeSession),
    mockAttempts: mockSnap.docs.map((d) => d.data() as MockExamAttempt),
    certificates: certsSnap.docs.map((d) => d.data() as CertificateRecord),
    activities,
    publishedCourses: ownedCoursesSnap.docs.map((d) => parseCourseDoc(d.data() as Record<string, unknown>)),
  };
}

// ─── Assignments, Contact & Admin Reads ────────────────────────────────────
export async function submitAssignment(params: {
  userId: string;
  studentName: string;
  courseId: string;
  assignmentTitle: string;
  content: string;
}) {
  const submissionId = makeSafeId('sub');
  const path = `assignmentSubmissions/${submissionId}`;
  try {
    await setDoc(doc(db, 'assignmentSubmissions', submissionId), {
      submissionId,
      userId: params.userId,
      studentName: params.studentName.slice(0, 120),
      courseId: params.courseId.slice(0, 128),
      assignmentTitle: params.assignmentTitle.slice(0, 160),
      content: params.content.slice(0, 5000),
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return submissionId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitContactMessage(params: {
  name: string;
  email: string;
  topic: string;
  message: string;
}) {
  const messageId = makeSafeId('msg');
  const path = `contactMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      messageId,
      name: params.name.slice(0, 120),
      email: params.email.slice(0, 160),
      topic: params.topic.slice(0, 80),
      message: params.message.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
    return messageId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function writeAuditLog(
  actorUid: string,
  action: string,
  targetId: string,
  details: string
) {
  const logId = makeSafeId('log');
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      logId,
      actorUid,
      action: action.slice(0, 120),
      targetId: targetId.slice(0, 160),
      details: details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function fetchAdminDashboardData() {
  const [usersSnap, enrollSnap, msgSnap, logsSnap, certSnap, subsSnap, activitySnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(150))),
    getDocs(query(collection(db, 'enrollments'), limit(150))),
    getDocs(query(collection(db, 'contactMessages'), limit(60))),
    getDocs(query(collection(db, 'auditLogs'), limit(80))),
    getDocs(query(collection(db, 'certificates'), limit(120))),
    getDocs(query(collection(db, 'assignmentSubmissions'), limit(100))),
    getDocs(query(collection(db, 'userActivityLogs'), limit(100))),
  ]);
  return {
    users: usersSnap.docs.map((d) => d.data() as UserProfile),
    enrollments: enrollSnap.docs.map((d) => d.data() as Enrollment),
    messages: msgSnap.docs.map((d) => d.data() as ContactMessage),
    auditLogs: logsSnap.docs.map((d) => d.data() as AuditLog),
    certificates: certSnap.docs.map((d) => d.data() as CertificateRecord),
    submissions: subsSnap.docs.map((d) => d.data() as AssignmentSubmission),
    activities: activitySnap.docs
      .map((d) => d.data() as UserActivityLog)
      .sort((a, b) => (b.timestampIso || '').localeCompare(a.timestampIso || '')),
  };
}
