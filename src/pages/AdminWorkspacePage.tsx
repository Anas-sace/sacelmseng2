import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Loader2,
  Database,
  Users,
  QrCode,
  BookOpen,
  Award,
  Activity,
  CheckCircle2,
  XCircle,
  Search,
  Trash2,
  ExternalLink,
  Calendar,
  Clock,
  Eye,
  X,
  Upload,
  Shield,
  MessageSquare,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  fetchAdminDashboardData,
  fetchAllCoursesForAdmin,
  fetchAllTrainersForAdmin,
  adminSetCourseApproval,
  deleteCourseFromFirestore,
  adminSetTrainerStatus,
  adminSetUserRole,
  adminReviewEnrollmentPayment,
  publishStarterCatalogToFirestore,
  fetchPaymentSettings,
  savePaymentSettings,
  DEFAULT_PAYMENT_SETTINGS,
  fetchUserFullAnalyticsForAdmin,
} from '../lib/store';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { SaceBrochureCurveHeader, SaceDualBar } from '../components/BrochureMotifs';
import { ProgressRing } from '../components/AchievementCelebration';
import type {
  Course,
  TrainerProfile,
  UserProfile,
  Enrollment,
  ContactMessage,
  AuditLog,
  CertificateRecord,
  UserActivityLog,
  PaymentSettings,
  LessonProgressRecord,
  AssessmentResult,
  PracticeSession,
  MockExamAttempt,
} from '../types';

type AdminTab =
  | 'overview'
  | 'payments'
  | 'courses'
  | 'users'
  | 'trainers'
  | 'payment-settings'
  | 'enrolments'
  | 'messages'
  | 'audit';

interface UserAnalyticsBundle {
  enrollments: Enrollment[];
  lessonProgress: LessonProgressRecord[];
  assessments: AssessmentResult[];
  practiceSessions: PracticeSession[];
  mockAttempts: MockExamAttempt[];
  certificates: CertificateRecord[];
  activities: UserActivityLog[];
  publishedCourses: Course[];
}

export const AdminWorkspacePage: React.FC = () => {
  const { firebaseUser, isAdmin, isSuperAdmin, navigate, showToast, refreshCatalog } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [trainers, setTrainers] = useState<TrainerProfile[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [activities, setActivities] = useState<UserActivityLog[]>([]);

  // Filters & modals
  const [paymentFilter, setPaymentFilter] = useState<'pending_payment' | 'verified' | 'rejected' | 'all'>('pending_payment');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [courseRejectNotes, setCourseRejectNotes] = useState<Record<string, string>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userAnalytics, setUserAnalytics] = useState<UserAnalyticsBundle | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [hoveredUserUid, setHoveredUserUid] = useState<string | null>(null);

  // Payment QR Settings
  const [paySettings, setPaySettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [savingPaySettings, setSavingPaySettings] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const loadAll = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    try {
      const [cs, ts, extra, ps] = await Promise.all([
        fetchAllCoursesForAdmin(),
        fetchAllTrainersForAdmin(),
        fetchAdminDashboardData(),
        fetchPaymentSettings(),
      ]);
      setCourses(cs);
      setTrainers(ts);
      setUsers(extra.users);
      setEnrollments(extra.enrollments);
      setMessages(extra.messages);
      setAuditLogs(extra.auditLogs);
      setCertificates(extra.certificates);
      setActivities(extra.activities || []);
      setPaySettings(ps);
    } catch (err) {
      console.error('Admin load error:', err);
      showToast('Some admin collections could not be loaded.', 'error');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const userStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { enrolled: number; completed: number; pendingProof: number; published: number; certs: number }
    >();
    const ensure = (uid: string) => {
      if (!map.has(uid)) {
        map.set(uid, { enrolled: 0, completed: 0, pendingProof: 0, published: 0, certs: 0 });
      }
      return map.get(uid)!;
    };
    enrollments.forEach((e) => {
      const s = ensure(e.userId);
      if (e.paymentStatus === 'free' || e.paymentStatus === 'verified') s.enrolled += 1;
      if (e.status === 'completed') s.completed += 1;
      if (e.paymentStatus === 'pending_payment') s.pendingProof += 1;
    });
    courses.forEach((c) => {
      ensure(c.ownerUid).published += 1;
    });
    certificates.forEach((cert) => {
      ensure(cert.userId).certs += 1;
    });
    return map;
  }, [enrollments, courses, certificates]);

  const pendingPayments = enrollments.filter((e) => e.paymentStatus === 'pending_payment');
  const pendingCourses = courses.filter((c) => c.approvalStatus === 'pending');
  const pendingTrainers = trainers.filter((t) => t.verificationStatus === 'pending');

  const filteredPayments = enrollments.filter((e) => {
    if (paymentFilter === 'all') return e.paymentStatus !== 'free';
    return e.paymentStatus === paymentFilter;
  });

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.mobile || '').toLowerCase().includes(q) ||
      (u.country || '').toLowerCase().includes(q)
    );
  });

  const handleOpenUser = async (u: UserProfile) => {
    setSelectedUser(u);
    setUserAnalytics(null);
    setLoadingAnalytics(true);
    try {
      const bundle = await fetchUserFullAnalyticsForAdmin(u.uid);
      setUserAnalytics(bundle);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load user analytics.', 'error');
    } finally {
      setLoadingAnalytics(false);
    }
  };

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Shield className="h-12 w-12 text-[#520380]/50 mx-auto" />
        <h1 className="mt-3 font-display text-2xl font-bold text-[#1C1524]">SACE Superadmin Console</h1>
        <p className="mt-2 text-sm text-[#5C5366]">
          Administrator or Superadmin privileges are required to access platform management, approvals, and LMS monitoring.
        </p>
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard', tab: 'home' })}
          className="mt-5 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const handlePublishCatalog = async () => {
    setSyncing(true);
    try {
      await publishStarterCatalogToFirestore(firebaseUser.uid);
      showToast('Starter SACE courses and faculty published to Firestore.', 'success');
      await loadAll();
      await refreshCatalog();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish starter catalog.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingQr(true);
    try {
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.85,
        maxBytes: 360000,
      });
      setPaySettings((prev) => ({ ...prev, customQrDataUrl: compressed }));
      showToast('Custom QR image loaded. Click Save Settings to apply.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process QR image.', 'error');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPaySettings(true);
    try {
      await savePaymentSettings({
        settingsId: 'default',
        accountName: paySettings.accountName,
        payId: paySettings.payId,
        bsb: paySettings.bsb,
        accountNumber: paySettings.accountNumber,
        upiId: paySettings.upiId,
        instructions: paySettings.instructions,
        customQrDataUrl: paySettings.customQrDataUrl,
      });
      showToast('Payment QR settings saved for student checkout.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save payment settings.', 'error');
    } finally {
      setSavingPaySettings(false);
    }
  };

  const tabs: [AdminTab, string, number?][] = [
    ['overview', 'Overview'],
    ['payments', 'Payment Proofs', pendingPayments.length || undefined],
    ['courses', 'Course Approvals', pendingCourses.length || undefined],
    ['users', `Users & Monitoring (${users.length})`],
    ['payment-settings', 'QR Payment Setup'],
    ['trainers', `Trainers`, pendingTrainers.length || undefined],
    ['enrolments', `Enrolments (${enrollments.length})`],
    ['messages', `Messages (${messages.length})`],
    ['audit', 'Audit Logs'],
  ];

  return (
    <div className="min-h-screen bg-[#FAF9FC]">
      <header className="border-b border-[#E7E3EC] bg-white px-4 sm:px-8 h-16 flex items-center justify-between sticky top-0 z-30">
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard', tab: 'home' })}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C5366] hover:text-[#520380]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Student Dashboard
        </button>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F0FA] px-3 py-1 text-xs font-bold text-[#520380]">
            <Shield className="h-3.5 w-3.5 text-[#FFB025]" />
            {isSuperAdmin ? 'SACE Superadmin Console' : 'SACE Admin Console'}
          </span>
        </div>
      </header>
      <SaceDualBar />

      <div className="mx-auto max-w-7xl px-4 sm:px-8 py-8 space-y-6">
        <SaceBrochureCurveHeader
          eyebrow={isSuperAdmin ? 'Superadmin Governance · Live LMS Control' : 'Admin Governance'}
          title="Platform Monitoring & Approvals"
          subtitle="Review QR payment proofs to unlock student access, approve submitted courses with schedules and resources, hover any user for course counts, and click to inspect full LMS activity."
          rightSlot={
            <button
              type="button"
              disabled={syncing}
              onClick={handlePublishCatalog}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFB025] px-4 py-2.5 text-xs font-bold text-[#1C1524] hover:brightness-95 disabled:opacity-60 whitespace-nowrap"
            >
              {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />}
              Publish Starter Catalog
            </button>
          }
        />

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E7E3EC] bg-white p-1.5 shadow-xs">
          {tabs.map(([id, label, badge]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === id
                  ? 'bg-[#520380] text-white'
                  : 'text-[#5C5366] hover:bg-[#F6F0FA] hover:text-[#520380]'
              }`}
            >
              {label}
              {badge !== undefined && badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    tab === id ? 'bg-[#FFB025] text-[#1C1524]' : 'bg-[#FFB025]/25 text-[#520380]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="p-12 text-sm text-[#5C5366] flex items-center justify-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#520380]" /> Loading Superadmin records...
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: users.length, icon: Users, accent: 'text-[#520380]', jump: 'users' as AdminTab },
                    { label: 'Pending Payment Proofs', value: pendingPayments.length, icon: QrCode, accent: 'text-[#B45309]', jump: 'payments' as AdminTab },
                    { label: 'Courses Pending Approval', value: pendingCourses.length, icon: BookOpen, accent: 'text-[#520380]', jump: 'courses' as AdminTab },
                    { label: 'Certificates Issued', value: certificates.length, icon: Award, accent: 'text-emerald-700', jump: 'overview' as AdminTab },
                    { label: 'Active Enrolments', value: enrollments.filter((e) => e.paymentStatus === 'free' || e.paymentStatus === 'verified').length, icon: CheckCircle2, accent: 'text-emerald-700', jump: 'enrolments' as AdminTab },
                    { label: 'Published Courses', value: courses.filter((c) => c.approvalStatus === 'approved').length, icon: Sparkles, accent: 'text-[#520380]', jump: 'courses' as AdminTab },
                    { label: 'Pending Trainers', value: pendingTrainers.length, icon: Shield, accent: 'text-[#B45309]', jump: 'trainers' as AdminTab },
                    { label: 'LMS Activity Events', value: activities.length, icon: Activity, accent: 'text-[#520380]', jump: 'users' as AdminTab },
                  ].map((k) => {
                    const Icon = k.icon;
                    return (
                      <button
                        key={k.label}
                        type="button"
                        onClick={() => setTab(k.jump)}
                        className="text-left rounded-xl border border-[#E7E3EC] bg-white p-5 hover:border-[#520380]/40 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#5C5366]">{k.label}</span>
                          <Icon className={`h-4 w-4 ${k.accent}`} />
                        </div>
                        <div className="mt-2 font-display text-3xl font-bold text-[#1C1524] tabular-nums">{k.value}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Actionable alerts & recent LMS activity */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <h2 className="font-display text-base font-bold text-[#1C1524]">Pending Approvals Queue</h2>
                    <div className="space-y-2.5 text-sm">
                      <button
                        type="button"
                        onClick={() => setTab('payments')}
                        className="w-full rounded-lg border border-[#FFB025]/50 bg-[#FFF8E6] p-3.5 flex items-center justify-between hover:bg-[#FFF2CC]"
                      >
                        <span className="font-medium text-[#1C1524]">QR Payment Proofs awaiting review</span>
                        <span className="rounded-full bg-[#520380] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                          {pendingPayments.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('courses')}
                        className="w-full rounded-lg border border-[#E7E3EC] bg-[#F6F0FA] p-3.5 flex items-center justify-between hover:bg-[#EDE3F5]"
                      >
                        <span className="font-medium text-[#1C1524]">Submitted courses awaiting publication</span>
                        <span className="rounded-full bg-[#520380] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                          {pendingCourses.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('trainers')}
                        className="w-full rounded-lg border border-[#E7E3EC] bg-white p-3.5 flex items-center justify-between hover:bg-[#FAF9FC]"
                      >
                        <span className="font-medium text-[#1C1524]">Trainer applications pending review</span>
                        <span className="rounded-full bg-[#FFB025] px-2.5 py-0.5 text-xs font-bold text-[#1C1524] tabular-nums">
                          {pendingTrainers.length}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <h2 className="font-display text-base font-bold text-[#1C1524]">Recent LMS Activity Stream</h2>
                    {activities.length === 0 ? (
                      <p className="text-xs text-[#5C5366]">No activity logs recorded yet.</p>
                    ) : (
                      <div className="divide-y divide-[#E7E3EC] max-h-60 overflow-y-auto pr-1">
                        {activities.slice(0, 12).map((act) => (
                          <div key={act.logId} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <span className="font-semibold text-[#520380]">{act.userName || act.userEmail || 'User'}</span>
                              <span className="text-[#1C1524]"> · {act.action}</span>
                              <div className="text-[#5C5366] truncate">{act.details}</div>
                            </div>
                            <span className="text-[10px] text-[#5C5366] shrink-0 tabular-nums">
                              {act.timestampIso ? new Date(act.timestampIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* QR PAYMENT PROOF APPROVALS */}
            {tab === 'payments' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#1C1524]">QR Payment Proof Approvals</h2>
                    <p className="text-xs text-[#5C5366]">
                      Verify uploaded screenshots before unlocking course access. Approving automatically aligns the student's daily learning tasks.
                    </p>
                  </div>
                  <div className="flex rounded-lg border border-[#E7E3EC] bg-white p-1">
                    {(
                      [
                        ['pending_payment', 'Pending'],
                        ['verified', 'Approved'],
                        ['rejected', 'Rejected'],
                        ['all', 'All Paid'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentFilter(id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                          paymentFilter === id ? 'bg-[#520380] text-white' : 'text-[#5C5366]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredPayments.length === 0 ? (
                  <div className="rounded-xl border border-[#E7E3EC] bg-white p-10 text-center text-sm text-[#5C5366]">
                    No payment proof submissions in this queue.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredPayments.map((enr) => {
                      const matchingCourse = courses.find((c) => c.courseId === enr.courseId);
                      return (
                        <div key={enr.enrollmentId} className="rounded-2xl border border-[#E7E3EC] bg-white p-5 space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  enr.paymentStatus === 'verified'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : enr.paymentStatus === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-[#FFF8E6] text-[#8A5A00]'
                                }`}
                              >
                                {enr.paymentStatus === 'pending_payment' ? 'Pending Review' : enr.paymentStatus}
                              </span>
                              <h3 className="mt-1 font-display text-base font-bold text-[#1C1524]">{enr.courseTitle}</h3>
                              <p className="text-xs text-[#5C5366]">
                                <strong>{enr.userName || 'Student'}</strong> · {enr.userEmail || enr.userId}
                              </p>
                            </div>
                            <div className="font-display text-xl font-bold text-[#520380] tabular-nums shrink-0">
                              AUD ${enr.amountAud}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-4 items-start rounded-xl bg-[#FAF9FC] border border-[#E7E3EC] p-3.5">
                            {enr.paymentProofUrl ? (
                              <button
                                type="button"
                                onClick={() => setLightboxUrl(enr.paymentProofUrl!)}
                                className="relative group shrink-0 rounded-lg overflow-hidden border border-[#E7E3EC] bg-white"
                                title="Click to enlarge receipt"
                              >
                                <img
                                  src={enr.paymentProofUrl}
                                  alt="Payment proof"
                                  className="h-28 w-28 object-cover"
                                />
                                <span className="absolute inset-0 bg-[#1C1524]/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] font-semibold transition-opacity">
                                  <Eye className="h-4 w-4 mr-1" /> Zoom
                                </span>
                              </button>
                            ) : (
                              <div className="h-28 w-28 rounded-lg border border-dashed border-[#E7E3EC] bg-white flex items-center justify-center text-[11px] text-[#5C5366] text-center px-2 shrink-0">
                                No screenshot attached
                              </div>
                            )}
                            <div className="text-xs space-y-1.5 flex-1 min-w-0">
                              <div>
                                <span className="text-[#5C5366]">Reference ID:</span>{' '}
                                <span className="font-mono font-bold text-[#520380]">{enr.paymentRef || '—'}</span>
                              </div>
                              {enr.paymentProofNote && (
                                <div>
                                  <span className="text-[#5C5366]">Student note:</span>{' '}
                                  <span className="text-[#1C1524]">{enr.paymentProofNote}</span>
                                </div>
                              )}
                              {enr.paymentSubmittedAt && (
                                <div className="text-[11px] text-[#5C5366]">
                                  Submitted: {new Date(enr.paymentSubmittedAt).toLocaleString()}
                                </div>
                              )}
                              {enr.rejectionReason && (
                                <div className="text-red-700">
                                  <strong>Last rejection reason:</strong> {enr.rejectionReason}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2.5 pt-2 border-t border-[#E7E3EC]">
                            <input
                              type="text"
                              value={rejectReasons[enr.enrollmentId] || ''}
                              onChange={(e) =>
                                setRejectReasons((p) => ({ ...p, [enr.enrollmentId]: e.target.value }))
                              }
                              placeholder="Optional rejection reason (sent to student if rejecting)"
                              className="w-full rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminReviewEnrollmentPayment({
                                    enrollment: enr,
                                    decision: 'verified',
                                    actorUid: firebaseUser.uid,
                                    course: matchingCourse,
                                  });
                                  showToast(`Approved payment & unlocked "${enr.courseTitle}"!`, 'success');
                                  await loadAll();
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve &amp; Unlock Course
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminReviewEnrollmentPayment({
                                    enrollment: enr,
                                    decision: 'rejected',
                                    actorUid: firebaseUser.uid,
                                    rejectionReason: rejectReasons[enr.enrollmentId]?.trim(),
                                  });
                                  showToast(`Rejected proof for ${enr.courseTitle}.`, 'info');
                                  await loadAll();
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject Proof
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* COURSE PUBLISH APPROVALS */}
            {tab === 'courses' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#1C1524]">
                  Course Publishing &amp; Approvals ({courses.length})
                </h2>
                {courses.length === 0 ? (
                  <p className="rounded-xl border border-[#E7E3EC] bg-white p-8 text-sm text-[#5C5366]">
                    No courses in Firestore yet. Click "Publish Starter Catalog" above.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {courses.map((c) => (
                      <div key={c.courseId} className="rounded-2xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  c.approvalStatus === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : c.approvalStatus === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : c.approvalStatus === 'pending'
                                    ? 'bg-[#FFF8E6] text-[#8A5A00]'
                                    : 'bg-[#F6F0FA] text-[#520380]'
                                }`}
                              >
                                {c.approvalStatus}
                              </span>
                              <span className="text-xs font-semibold text-[#520380]">
                                {c.source === 'sace' ? 'SACE Institutional' : 'User / Trainer Submitted'}
                              </span>
                              <span className="text-xs text-[#5C5366]">· {c.isFree ? 'Free' : `AUD $${c.priceAud}`}</span>
                            </div>
                            <h3 className="font-display text-lg font-bold text-[#1C1524]">{c.title}</h3>
                            <p className="text-xs text-[#5C5366]">
                              By <strong>{c.trainerName}</strong> · {c.level} · {c.durationWeeks} weeks
                            </p>
                            <p className="text-xs text-[#1C1524] leading-relaxed pt-1">{c.description}</p>
                          </div>

                          <div className="flex flex-wrap gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await adminSetCourseApproval(c.courseId, 'approved', firebaseUser.uid, '');
                                showToast(`Approved & published "${c.title}"!`, 'success');
                                await loadAll();
                                await refreshCatalog();
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminSetCourseApproval(
                                  c.courseId,
                                  'rejected',
                                  firebaseUser.uid,
                                  courseRejectNotes[c.courseId]?.trim() || 'Please revise course details and materials.'
                                );
                                showToast(`Rejected "${c.title}".`, 'info');
                                await loadAll();
                                await refreshCatalog();
                              }}
                              className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCourseFromFirestore(c.courseId);
                                showToast(`Deleted "${c.title}".`, 'success');
                                await loadAll();
                                await refreshCatalog();
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3EC] px-3 py-2 text-xs font-semibold text-[#5C5366] hover:text-red-700"
                              title="Delete course"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Schedule + Materials Preview */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[#E7E3EC] text-xs">
                          <div className="rounded-lg bg-[#FAF9FC] p-3 space-y-1">
                            <div className="font-semibold text-[#520380]">Scheduled Date &amp; Time</div>
                            {c.scheduleDate || c.scheduleTime ? (
                              <div className="flex flex-wrap items-center gap-3 text-[#1C1524]">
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
                            ) : (
                              <span className="text-[#5C5366]">Self-paced / No fixed session time</span>
                            )}
                          </div>

                          <div className="rounded-lg bg-[#FAF9FC] p-3 space-y-1">
                            <div className="font-semibold text-[#520380]">
                              Submitted Materials &amp; Resources ({c.materials?.length || 0})
                            </div>
                            {c.materials && c.materials.length > 0 ? (
                              <ul className="space-y-1">
                                {c.materials.map((m) => (
                                  <li key={m.id} className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-[#1C1524] truncate">
                                      <FileText className="h-3 w-3 text-[#FFB025] shrink-0" />
                                      <strong>[{m.kind.toUpperCase()}]</strong> {m.title}
                                    </span>
                                    {m.url && /^https?:\/\//.test(m.url) && (
                                      <a
                                        href={m.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#520380] hover:underline inline-flex items-center gap-0.5 shrink-0"
                                      >
                                        Open <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[#5C5366]">No extra materials attached</span>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={courseRejectNotes[c.courseId] || ''}
                          onChange={(e) =>
                            setCourseRejectNotes((p) => ({ ...p, [c.courseId]: e.target.value }))
                          }
                          placeholder="Optional note if rejecting this course submission..."
                          className="w-full rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* USERS DIRECTORY WITH HOVER COURSE COUNTS + CLICK ANALYTICS & MONITORING */}
            {tab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#1C1524]">
                      Users Directory &amp; LMS Monitoring
                    </h2>
                    <p className="text-xs text-[#5C5366]">
                      <strong>Hover</strong> over any user to see how many courses they have taken. <strong>Click</strong> any user row to view full analytics, courses, and LMS activity logs.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="h-4 w-4 text-[#5C5366] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, mobile, country..."
                      className="w-full rounded-lg border border-[#E7E3EC] bg-white pl-9 pr-3 py-2 text-xs focus:border-[#520380] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
                  {filteredUsers.map((u) => {
                    const stats = userStatsMap.get(u.uid) || {
                      enrolled: 0,
                      completed: 0,
                      pendingProof: 0,
                      published: 0,
                      certs: 0,
                    };
                    const initials = (u.fullName || 'U')
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();
                    return (
                      <div
                        key={u.uid}
                        onMouseEnter={() => setHoveredUserUid(u.uid)}
                        onMouseLeave={() => setHoveredUserUid(null)}
                        onClick={() => handleOpenUser(u)}
                        className="relative p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F6F0FA]/60 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt={u.fullName}
                              className="h-11 w-11 rounded-full object-cover border-2 border-[#FFB025] shrink-0"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-full bg-[#520380] text-white flex items-center justify-center font-display text-sm font-bold shrink-0">
                              {initials}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#1C1524] flex flex-wrap items-center gap-2">
                              <span className="truncate">{u.fullName}</span>
                              <span className="rounded bg-[#F6F0FA] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#520380]">
                                {u.role}
                              </span>
                              <span className="rounded bg-[#FFF8E6] px-1.5 py-0.5 text-[10px] font-semibold text-[#8A5A00]">
                                CEFR {u.cefrLevel}
                              </span>
                            </div>
                            <div className="text-xs text-[#5C5366] truncate">
                              {u.email}
                              {u.mobile ? ` · ${u.mobile}` : ''}
                              {u.country ? ` · ${u.country}` : ''}
                            </div>
                            <div className="text-[11px] text-[#5C5366] mt-0.5">
                              Goal: {u.targetOutcome || u.examInterest || 'Not set'} · Assessment: {u.assessmentCompleted ? 'Done' : 'Pending'}
                            </div>
                          </div>
                        </div>

                        {/* Hover popover displaying exact number of courses taken */}
                        {hoveredUserUid === u.uid && (
                          <div className="pointer-events-none hidden md:flex items-center gap-3 rounded-xl border-2 border-[#FFB025] bg-[#520380] text-white px-4 py-2 shadow-xl z-20 text-xs animate-sace-fade-up">
                            <div className="text-center">
                              <div className="font-display text-base font-bold text-[#FFB025] tabular-nums">{stats.enrolled}</div>
                              <div className="text-[10px] text-white/80">Courses Taken</div>
                            </div>
                            <div className="h-6 w-px bg-white/20" />
                            <div className="text-center">
                              <div className="font-display text-base font-bold tabular-nums">{stats.completed}</div>
                              <div className="text-[10px] text-white/80">Completed</div>
                            </div>
                            <div className="h-6 w-px bg-white/20" />
                            <div className="text-center">
                              <div className="font-display text-base font-bold tabular-nums">{stats.published}</div>
                              <div className="text-[10px] text-white/80">Published</div>
                            </div>
                            <div className="h-6 w-px bg-white/20" />
                            <div className="text-center">
                              <div className="font-display text-base font-bold tabular-nums">{stats.certs}</div>
                              <div className="text-[10px] text-white/80">Certs</div>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <span className="md:hidden rounded-lg bg-[#F6F0FA] px-2 py-1 text-[11px] font-bold text-[#520380] tabular-nums">
                            {stats.enrolled} course{stats.enrolled === 1 ? '' : 's'}
                          </span>
                          <select
                            value={u.role}
                            onChange={async (e) => {
                              await adminSetUserRole(
                                u.uid,
                                e.target.value as UserProfile['role'],
                                firebaseUser.uid
                              );
                              showToast(`Updated role for ${u.fullName}.`, 'success');
                              await loadAll();
                            }}
                            className="rounded-lg border border-[#E7E3EC] bg-white px-2.5 py-1.5 text-xs font-medium"
                          >
                            <option value="student">Student</option>
                            <option value="trainer">Trainer</option>
                            <option value="admin">Admin</option>
                            {isSuperAdmin && <option value="superadmin">Superadmin</option>}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleOpenUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <Eye className="h-3.5 w-3.5" /> Inspect
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* QR PAYMENT SETTINGS */}
            {tab === 'payment-settings' && (
              <form
                onSubmit={handleSavePaymentSettings}
                className="max-w-3xl rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1C1524]">QR Payment Checkout Settings</h2>
                  <p className="text-xs text-[#5C5366] mt-0.5">
                    Configure the bank / PayID / UPI details and optional custom QR code image shown to students when enrolling in paid courses.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Account / College Name</label>
                    <input
                      value={paySettings.accountName}
                      onChange={(e) => setPaySettings((p) => ({ ...p, accountName: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">PayID</label>
                    <input
                      value={paySettings.payId}
                      onChange={(e) => setPaySettings((p) => ({ ...p, payId: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">BSB</label>
                    <input
                      value={paySettings.bsb}
                      onChange={(e) => setPaySettings((p) => ({ ...p, bsb: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Account Number</label>
                    <input
                      value={paySettings.accountNumber}
                      onChange={(e) => setPaySettings((p) => ({ ...p, accountNumber: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">UPI ID (for dynamic QR generation if no custom QR uploaded)</label>
                    <input
                      value={paySettings.upiId}
                      onChange={(e) => setPaySettings((p) => ({ ...p, upiId: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Checkout Instructions</label>
                    <textarea
                      rows={3}
                      value={paySettings.instructions}
                      onChange={(e) => setPaySettings((p) => ({ ...p, instructions: e.target.value }))}
                      className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-4 flex flex-col sm:flex-row items-center gap-5">
                  {paySettings.customQrDataUrl ? (
                    <img
                      src={paySettings.customQrDataUrl}
                      alt="Custom payment QR"
                      className="h-32 w-32 rounded-lg border border-[#E7E3EC] bg-white object-contain p-1.5 shrink-0"
                    />
                  ) : (
                    <div className="h-32 w-32 rounded-lg border border-dashed border-[#520380]/30 bg-white flex flex-col items-center justify-center text-center p-2 text-[11px] text-[#5C5366] shrink-0">
                      <QrCode className="h-7 w-7 text-[#520380]/40 mb-1" />
                      Auto-generated QR active
                    </div>
                  )}
                  <div className="space-y-2 text-xs text-center sm:text-left">
                    <div className="font-semibold text-[#1C1524]">Custom Official QR Image (Optional)</div>
                    <p className="text-[#5C5366]">
                      Upload your own bank/PayID/UPI QR image to display to all students during checkout.
                    </p>
                    <input
                      ref={qrInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleQrUpload}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                      <button
                        type="button"
                        disabled={uploadingQr}
                        onClick={() => qrInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-3.5 py-1.5 font-semibold text-white"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingQr ? 'Processing...' : 'Upload QR Image'}
                      </button>
                      {paySettings.customQrDataUrl && (
                        <button
                          type="button"
                          onClick={() => setPaySettings((p) => ({ ...p, customQrDataUrl: undefined }))}
                          className="rounded-lg border border-[#E7E3EC] bg-white px-3 py-1.5 font-semibold text-red-700"
                        >
                          Revert to Auto QR
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPaySettings}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#3B025C] disabled:opacity-60"
                >
                  {savingPaySettings && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save QR Payment Settings
                </button>
              </form>
            )}

            {/* TRAINERS */}
            {tab === 'trainers' && (
              <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
                {trainers.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5366]">No trainer profiles in Firestore yet.</p>
                ) : (
                  trainers.map((t) => (
                    <div key={t.trainerId} className="p-5 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-sm text-[#1C1524]">{t.displayName}</div>
                        <div className="text-xs text-[#5C5366]">{t.title} · Status: <strong>{t.verificationStatus}</strong></div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminSetTrainerStatus(t.trainerId, 'approved', firebaseUser.uid);
                            showToast(`${t.displayName} verified.`, 'success');
                            await loadAll();
                            await refreshCatalog();
                          }}
                          className="rounded-lg bg-[#520380] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminSetTrainerStatus(t.trainerId, 'rejected', firebaseUser.uid);
                            showToast(`${t.displayName} rejected.`, 'info');
                            await loadAll();
                          }}
                          className="rounded-lg border border-[#E7E3EC] px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ENROLMENTS */}
            {tab === 'enrolments' && (
              <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
                {enrollments.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5366]">No enrolments recorded yet.</p>
                ) : (
                  enrollments.map((enr) => (
                    <div key={enr.enrollmentId} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm tabular-nums">
                      <div>
                        <div className="font-semibold text-[#1C1524]">{enr.courseTitle}</div>
                        <div className="text-xs text-[#5C5366]">
                          {enr.userName || enr.userEmail || enr.userId} · Payment: <strong>{enr.paymentStatus}</strong> · AUD ${enr.amountAud}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#520380]">{enr.progressPct}% complete</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* MESSAGES */}
            {tab === 'messages' && (
              <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
                {messages.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5366]">No contact inquiries yet.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.messageId} className="p-5 space-y-1 text-sm">
                      <div className="font-semibold text-[#1C1524] flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-[#FFB025]" />
                        {m.name} · <span className="text-[#520380]">{m.topic}</span>
                      </div>
                      <div className="text-xs text-[#5C5366]">{m.email}</div>
                      <p className="pt-1 text-[#1C1524]">{m.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* AUDIT LOGS */}
            {tab === 'audit' && (
              <div className="rounded-xl border border-[#E7E3EC] bg-white divide-y divide-[#E7E3EC]">
                {auditLogs.length === 0 ? (
                  <p className="p-6 text-sm text-[#5C5366]">No administrative audit entries yet.</p>
                ) : (
                  auditLogs.map((l) => (
                    <div key={l.logId} className="p-4 text-xs flex flex-wrap justify-between gap-2">
                      <span><strong className="text-[#520380]">{l.action}</strong> · {l.details}</span>
                      <span className="font-mono text-[#5C5366]">target: {l.targetId}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Proof Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] bg-[#1C1524]/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-[#1C1524]/80 text-white flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
            <img src={lightboxUrl} alt="Full payment proof receipt" className="max-h-[84vh] w-auto object-contain rounded-xl" />
          </div>
        </div>
      )}

      {/* User Full Analytics & LMS Monitoring Drawer */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1524]/60 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-3xl h-full bg-[#FAF9FC] shadow-2xl overflow-y-auto flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#520380] text-white p-6 flex items-start justify-between gap-4 sticky top-0 z-10">
              <div className="flex items-center gap-4 min-w-0">
                {selectedUser.photoUrl ? (
                  <img
                    src={selectedUser.photoUrl}
                    alt={selectedUser.fullName}
                    className="h-14 w-14 rounded-full object-cover border-2 border-[#FFB025] shrink-0"
                  />
                ) : (
                  <div className="h-14 w-14 rounded-full bg-[#FFB025] text-[#520380] flex items-center justify-center font-display text-xl font-bold shrink-0">
                    {(selectedUser.fullName || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#FFB025]">
                    {selectedUser.role} · CEFR {selectedUser.cefrLevel}
                  </div>
                  <h2 className="font-display text-xl font-bold truncate">{selectedUser.fullName}</h2>
                  <p className="text-xs text-white/80 truncate">{selectedUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="h-8 w-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[4px] bg-[#FFB025] shrink-0" />

            <div className="p-6 space-y-6">
              {/* Profile Details */}
              <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div><div className="text-[#5C5366]">Mobile</div><div className="font-semibold text-[#1C1524]">{selectedUser.mobile || '—'}</div></div>
                <div><div className="text-[#5C5366]">Country</div><div className="font-semibold text-[#1C1524]">{selectedUser.country || '—'}</div></div>
                <div><div className="text-[#5C5366]">Exam Interest</div><div className="font-semibold text-[#1C1524]">{selectedUser.examInterest || '—'}</div></div>
                <div><div className="text-[#5C5366]">Target Outcome</div><div className="font-semibold text-[#1C1524]">{selectedUser.targetOutcome || '—'}</div></div>
                <div><div className="text-[#5C5366]">Schedule</div><div className="font-semibold text-[#1C1524]">{selectedUser.preferredSchedule || '—'}</div></div>
                <div><div className="text-[#5C5366]">Daily Target</div><div className="font-semibold text-[#1C1524]">{selectedUser.dailyMinutes || 30} min</div></div>
                <div className="col-span-2 sm:col-span-3">
                  <div className="text-[#5C5366]">Learning Goals</div>
                  <div className="font-medium text-[#1C1524] mt-0.5">{selectedUser.learningGoals || 'Not specified'}</div>
                </div>
                {selectedUser.bio && (
                  <div className="col-span-2 sm:col-span-3">
                    <div className="text-[#5C5366]">Bio</div>
                    <div className="text-[#1C1524] mt-0.5">{selectedUser.bio}</div>
                  </div>
                )}
              </div>

              {loadingAnalytics || !userAnalytics ? (
                <div className="p-8 text-center text-sm text-[#5C5366] flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#520380]" /> Loading full user analytics &amp; LMS activity...
                </div>
              ) : (
                <>
                  {/* KPI Mini Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Courses Enrolled', value: userAnalytics.enrollments.length },
                      { label: 'Lessons Completed', value: userAnalytics.lessonProgress.filter((l) => l.completed).length },
                      { label: 'Practice & Mocks', value: userAnalytics.practiceSessions.length + userAnalytics.mockAttempts.length },
                      { label: 'Published Courses', value: userAnalytics.publishedCourses.length },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-[#E7E3EC] bg-white p-3.5 text-center">
                        <div className="font-display text-2xl font-bold text-[#520380] tabular-nums">{s.value}</div>
                        <div className="text-[11px] text-[#5C5366]">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Latest Assessment */}
                  {userAnalytics.assessments[0] && (
                    <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-[#1C1524]">Latest 6-Skill Assessment</h3>
                        <span className="rounded bg-[#F6F0FA] px-2 py-0.5 text-xs font-bold text-[#520380]">
                          CEFR {userAnalytics.assessments[0].cefrLevel} ({userAnalytics.assessments[0].overallPct}%)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        {(
                          [
                            ['Grammar', userAnalytics.assessments[0].grammarPct],
                            ['Vocabulary', userAnalytics.assessments[0].vocabularyPct],
                            ['Reading', userAnalytics.assessments[0].readingPct],
                            ['Listening', userAnalytics.assessments[0].listeningPct],
                            ['Writing', userAnalytics.assessments[0].writingPct],
                            ['Speaking', userAnalytics.assessments[0].speakingPct],
                          ] as [string, number][]
                        ).map(([label, val]) => (
                          <div key={label} className="space-y-1">
                            <div className="flex justify-between"><span>{label}</span><strong>{val}%</strong></div>
                            <div className="h-1.5 rounded-full bg-[#F0EBF5] overflow-hidden">
                              <div className="h-full bg-[#520380]" style={{ width: `${val}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Enrolled Courses & Payment Statuses */}
                  <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#1C1524]">
                      Enrolled Courses ({userAnalytics.enrollments.length})
                    </h3>
                    {userAnalytics.enrollments.length === 0 ? (
                      <p className="text-xs text-[#5C5366]">No courses taken yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {userAnalytics.enrollments.map((enr) => (
                          <div key={enr.enrollmentId} className="rounded-lg border border-[#E7E3EC] p-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#1C1524] truncate">{enr.courseTitle}</div>
                              <div className="text-[11px] text-[#5C5366]">
                                Payment: <strong>{enr.paymentStatus}</strong> · {enr.completedCount}/{enr.totalLessons} lessons
                              </div>
                            </div>
                            <ProgressRing pct={enr.progressPct} size={42} strokeWidth={4} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mock Exams & Certificates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-2.5">
                      <h3 className="font-display text-sm font-bold text-[#1C1524]">
                        Mock Exam History ({userAnalytics.mockAttempts.length})
                      </h3>
                      {userAnalytics.mockAttempts.length === 0 ? (
                        <p className="text-xs text-[#5C5366]">No mocks attempted.</p>
                      ) : (
                        <ul className="space-y-2 text-xs">
                          {userAnalytics.mockAttempts.map((m) => (
                            <li key={m.attemptId} className="flex justify-between gap-2 border-b border-[#E7E3EC] pb-1.5 last:border-0">
                              <span className="truncate">{m.examType} ({m.difficulty || 'Medium'})</span>
                              <strong className="text-[#520380] shrink-0">
                                {m.examType === 'IELTS' ? `Band ${m.overallScore}` : `${m.overallScore}/90`}
                              </strong>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-2.5">
                      <h3 className="font-display text-sm font-bold text-[#1C1524]">
                        Certificates ({userAnalytics.certificates.length})
                      </h3>
                      {userAnalytics.certificates.length === 0 ? (
                        <p className="text-xs text-[#5C5366]">No certificates issued.</p>
                      ) : (
                        <ul className="space-y-2 text-xs">
                          {userAnalytics.certificates.map((c) => (
                            <li key={c.certificateId} className="border-b border-[#E7E3EC] pb-1.5 last:border-0">
                              <div className="font-semibold text-[#1C1524] truncate">{c.title}</div>
                              <div className="font-mono text-[10px] text-[#5C5366]">{c.certificateId}</div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Published Courses */}
                  {userAnalytics.publishedCourses.length > 0 && (
                    <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-2.5">
                      <h3 className="font-display text-sm font-bold text-[#1C1524]">
                        Courses Published by User ({userAnalytics.publishedCourses.length})
                      </h3>
                      <div className="space-y-2">
                        {userAnalytics.publishedCourses.map((pc) => (
                          <div key={pc.courseId} className="rounded-lg bg-[#FAF9FC] border border-[#E7E3EC] p-3 text-xs flex justify-between gap-2">
                            <div>
                              <div className="font-semibold text-[#1C1524]">{pc.title}</div>
                              <div className="text-[#5C5366]">{pc.materials?.length || 0} materials · {pc.scheduleDate || 'No date'}</div>
                            </div>
                            <span className="font-bold uppercase text-[10px] text-[#520380]">{pc.approvalStatus}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Full LMS Monitoring Activity Timeline */}
                  <div className="rounded-xl border border-[#E7E3EC] bg-white p-5 space-y-3">
                    <h3 className="font-display text-sm font-bold text-[#1C1524] inline-flex items-center gap-1.5">
                      <Activity className="h-4 w-4 text-[#FFB025]" />
                      LMS Activity Monitoring Timeline ({userAnalytics.activities.length})
                    </h3>
                    {userAnalytics.activities.length === 0 ? (
                      <p className="text-xs text-[#5C5366]">
                        No navigation or learning events logged yet for this user.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {userAnalytics.activities.map((a) => (
                          <div key={a.logId} className="rounded-lg bg-[#FAF9FC] border border-[#E7E3EC] p-3 text-xs flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-semibold text-[#520380]">
                                {a.action}{' '}
                                <span className="rounded bg-white border border-[#E7E3EC] px-1.5 py-0.5 text-[10px] font-medium text-[#5C5366] uppercase">
                                  {a.category}
                                </span>
                              </div>
                              <div className="text-[#1C1524] mt-0.5">{a.details}</div>
                            </div>
                            <span className="text-[10px] text-[#5C5366] whitespace-nowrap shrink-0 tabular-nums">
                              {a.timestampIso ? new Date(a.timestampIso).toLocaleString() : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
