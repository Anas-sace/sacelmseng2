export type UserRole = 'student' | 'trainer' | 'admin' | 'superadmin';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type ExamDifficulty = 'Easy' | 'Medium' | 'High';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile?: string;
  photoUrl?: string;
  bio?: string;
  country?: string;
  role: UserRole;
  cefrLevel: CefrLevel | 'Unassessed';
  onboardingCompleted: boolean;
  assessmentCompleted?: boolean;
  learningGoals?: string;
  targetOutcome?: string;
  examInterest?: 'IELTS' | 'PTE' | 'Both' | 'General English';
  preferredSchedule?: string;
  preferredFormat?: string;
  dailyMinutes?: number;
  lastActiveAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrainerProfile {
  trainerId: string;
  ownerUid: string;
  displayName: string;
  title: string;
  bio: string;
  specialties?: string;
  experienceYears?: number;
  qualifications?: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  isInstitutional: boolean;
  avatarInitials?: string;
  rating?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonItem {
  id: string;
  title: string;
  durationMinutes: number;
  type: 'video' | 'audio' | 'reading' | 'activity' | 'assessment';
  isPreview?: boolean;
  summary: string;
  notes: string;
  resources: { label: string; kind: string; content: string }[];
  classworkPrompt: string;
  quiz?: QuizQuestion[];
  mediaTranscript?: string;
}

export interface CourseModule {
  id: string;
  partLabel: string;
  title: string;
  lessons: LessonItem[];
}

export interface CourseMaterial {
  id: string;
  title: string;
  kind: 'video' | 'pdf' | 'slides' | 'document' | 'audio' | 'link' | 'worksheet';
  url?: string;
  notes?: string;
}

export interface Course {
  courseId: string;
  title: string;
  subtitle?: string;
  description: string;
  source: 'sace' | 'trainer';
  ownerUid: string;
  trainerName: string;
  category?: string;
  level: string;
  durationWeeks: number;
  lessonCount: number;
  priceAud: number;
  isFree: boolean;
  thumbnailUrl?: string;
  approvalStatus: 'draft' | 'pending' | 'approved' | 'rejected';
  completionThresholdPct?: number;
  outcomes?: string;
  rating?: number;
  scheduleDate?: string;
  scheduleTime?: string;
  scheduleTimezone?: string;
  materials?: CourseMaterial[];
  materialsJson?: string;
  rejectionNote?: string;
  modules: CourseModule[];
  curriculumJson?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enrollment {
  enrollmentId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  courseId: string;
  courseTitle: string;
  paymentStatus: 'free' | 'pending_payment' | 'verified' | 'rejected';
  paymentMethod?: 'free' | 'gateway' | 'qr_proof';
  amountAud: number;
  paymentRef?: string;
  paymentProofUrl?: string;
  paymentProofNote?: string;
  paymentSubmittedAt?: string;
  rejectionReason?: string;
  progressPct: number;
  completedCount: number;
  totalLessons: number;
  status: 'active' | 'completed';
  enrolledAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonProgressRecord {
  progressId: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  quizScore?: number;
  classworkResponse?: string;
  notes?: string;
  updatedAt?: unknown;
}

export type PlannerCategory =
  | 'Lesson'
  | 'Speaking'
  | 'Pronunciation'
  | 'Reading'
  | 'Listening'
  | 'Writing'
  | 'Grammar'
  | 'Vocabulary'
  | 'Exam Prep'
  | 'Assignment';

export type TaskActionTarget = 'player' | 'practice' | 'exams' | 'assessment' | 'courses';

export interface PlannerTask {
  taskId: string;
  userId: string;
  title: string;
  category: PlannerCategory;
  dueDate: string;
  durationMinutes: number;
  completed: boolean;
  source: 'auto' | 'student' | 'trainer';
  notes?: string;
  actionTarget?: TaskActionTarget;
  actionCourseId?: string;
  actionLessonId?: string;
  actionModule?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentResult {
  assessmentId: string;
  userId?: string;
  overallPct: number;
  cefrLevel: CefrLevel;
  grammarPct: number;
  vocabularyPct: number;
  readingPct: number;
  listeningPct: number;
  writingPct: number;
  speakingPct: number;
  strengths: string;
  improvements: string;
  recommendation: string;
  isAiEstimate: boolean;
  writingFeedback?: {
    summary: string;
    mistakes: { original: string; correction: string; reason: string }[];
  };
  speakingFeedback?: {
    transcript: string;
    summary: string;
    measuredWordsPerMinute: number | null;
  };
  createdAt?: unknown;
  completedAtIso?: string;
}

export interface PracticeSession {
  sessionId: string;
  userId: string;
  module: 'Talk' | 'Speak' | 'Pronunciation' | 'Read' | 'Listen' | 'Write' | 'Grammar' | 'Vocabulary';
  promptTitle: string;
  scoreLabel: string;
  performancePct?: number;
  feedbackSummary?: string;
  corrections?: string;
  isAiEstimate: boolean;
  createdAt?: unknown;
}

export interface MockExamAttempt {
  attemptId: string;
  userId: string;
  examType: 'IELTS' | 'PTE';
  difficulty?: ExamDifficulty;
  testTitle: string;
  overallScore: number;
  listeningScore: number;
  readingScore: number;
  writingScore: number;
  speakingScore: number;
  feedbackSummary?: string;
  strengths?: string;
  improvements?: string;
  isMockEstimate: true;
  createdAt?: unknown;
}

export interface AssignmentSubmission {
  submissionId: string;
  userId: string;
  studentName: string;
  courseId: string;
  assignmentTitle: string;
  content: string;
  status: 'submitted' | 'reviewed';
  gradeLabel?: string;
  trainerFeedback?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateRecord {
  certificateId: string;
  userId: string;
  studentName: string;
  type: 'assessment' | 'course' | 'mock_exam';
  title: string;
  detail: string;
  scoreSummary: string;
  issueDate: string;
  signatory: string;
  isEstimate: boolean;
  createdAt?: unknown;
}

export interface ContactMessage {
  messageId: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt?: unknown;
}

export interface AuditLog {
  logId: string;
  actorUid: string;
  action: string;
  targetId: string;
  details: string;
  createdAt?: unknown;
}

export interface UserActivityLog {
  logId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  action: string;
  category: 'navigation' | 'course' | 'lesson' | 'practice' | 'exam' | 'assessment' | 'payment' | 'profile' | 'publish';
  details: string;
  targetId?: string;
  timestampIso: string;
  createdAt?: unknown;
}

export interface PaymentSettings {
  settingsId: 'default';
  accountName: string;
  payId: string;
  bsb: string;
  accountNumber: string;
  upiId: string;
  instructions: string;
  customQrDataUrl?: string;
  updatedAt?: unknown;
}

export interface AchievementPayload {
  title: string;
  subtitle: string;
  badgeLabel: string;
  xpEarned?: number;
  tone?: 'purple' | 'gold' | 'emerald';
}

export type AppRoute =
  | { view: 'home' }
  | { view: 'about' }
  | { view: 'courses' }
  | { view: 'course-detail'; courseId: string }
  | { view: 'trainers' }
  | { view: 'assessment' }
  | { view: 'ielts-info' }
  | { view: 'pte-info' }
  | { view: 'contact' }
  | { view: 'login' }
  | { view: 'register' }
  | { view: 'onboarding' }
  | { view: 'verify-cert'; certId?: string }
  | { view: 'dashboard'; tab: DashboardTab; courseId?: string; lessonId?: string; practiceModule?: string }
  | { view: 'trainer-workspace' }
  | { view: 'admin-workspace' };

export type DashboardTab =
  | 'home'
  | 'courses'
  | 'player'
  | 'planner'
  | 'practice'
  | 'exams'
  | 'certificates'
  | 'profile';
