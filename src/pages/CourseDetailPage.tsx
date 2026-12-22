import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  PlayCircle,
  Clock,
  AlertCircle,
  Loader2,
  QrCode,
  Calendar,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createEnrollment,
  alignTasksWithEnrolledCourse,
  logUserActivity,
} from '../lib/store';
import { QrPaymentModal } from '../components/QrPaymentModal';

export const CourseDetailPage: React.FC<{ courseId: string }> = ({ courseId }) => {
  const {
    courses,
    enrollments,
    plannerTasks,
    firebaseUser,
    profile,
    navigate,
    refreshUserData,
    showToast,
    triggerAchievement,
  } = useApp();
  const [enrolling, setEnrolling] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const course = courses.find((c) => c.courseId === courseId);
  const enrollment = enrollments.find((e) => e.courseId === courseId);
  const isActiveEnrolled = Boolean(
    enrollment && (enrollment.paymentStatus === 'free' || enrollment.paymentStatus === 'verified')
  );
  const isPendingProof = Boolean(enrollment && enrollment.paymentStatus === 'pending_payment');
  const isRejectedProof = Boolean(enrollment && enrollment.paymentStatus === 'rejected');

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C1524]">Course not found</h1>
        <button
          type="button"
          onClick={() => navigate({ view: 'courses' })}
          className="mt-5 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Courses
        </button>
      </div>
    );
  }

  const outcomes = (course.outcomes || '').split('\n').map((s) => s.trim()).filter(Boolean);

  const handleEnrol = async () => {
    if (!firebaseUser) {
      showToast('Please sign in or register to enrol in this course.', 'info');
      navigate({ view: 'login' });
      return;
    }

    if (isActiveEnrolled) {
      const firstLesson = course.modules[0]?.lessons[0];
      navigate({
        view: 'dashboard',
        tab: 'player',
        courseId: course.courseId,
        lessonId: firstLesson?.id,
      });
      return;
    }

    if (!course.isFree) {
      // Paid course: open QR Scan & Payment Proof Upload Modal (course stays locked until admin approval!)
      setShowQrModal(true);
      return;
    }

    setEnrolling(true);
    try {
      await createEnrollment({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || 'SACE Student',
        userEmail: profile?.email || firebaseUser.email || '',
        course,
        paymentStatus: 'free',
        paymentMethod: 'free',
      });
      // Automatically align Today's Learning Tasks with the enrolled course!
      await alignTasksWithEnrolledCourse(firebaseUser.uid, course, plannerTasks);
      await logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || '',
        userEmail: profile?.email || firebaseUser.email || '',
        action: 'Enrolled in Free Course',
        category: 'course',
        details: `Enrolled in "${course.title}" and aligned daily learning tasks.`,
        targetId: course.courseId,
      });
      await refreshUserData();
      triggerAchievement({
        title: `Enrolled in ${course.title}!`,
        subtitle: "Your Today's Learning Tasks have been updated with direct links to your first lessons.",
        badgeLabel: 'New Course Started',
        xpEarned: 50,
        tone: 'purple',
      });
      navigate({
        view: 'dashboard',
        tab: 'player',
        courseId: course.courseId,
        lessonId: course.modules[0]?.lessons[0]?.id,
      });
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate({ view: 'courses' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C5366] hover:text-[#520380]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Courses
      </button>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main content */}
        <div className="lg:col-span-8 space-y-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5366]">
              <span className="font-semibold text-[#520380]">
                {course.source === 'sace' ? 'SACE Institutional Course' : 'Approved Independent Trainer Course'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{course.category || 'English'}</span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1524]">
              {course.title}
            </h1>
            <p className="mt-3 text-base text-[#5C5366] leading-relaxed">{course.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              <span className="font-medium text-[#1C1524]">Instructor: {course.trainerName}</span>
              {course.scheduleDate && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#520380] bg-[#F6F0FA] px-2.5 py-1 rounded-md">
                  <Calendar className="h-3.5 w-3.5" />
                  Starts {course.scheduleDate}
                  {course.scheduleTime ? ` · ${course.scheduleTime}` : ''}
                  {course.scheduleTimezone ? ` (${course.scheduleTimezone})` : ''}
                </span>
              )}
            </div>
          </div>

          {outcomes.length > 0 && (
            <section className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-6">
              <h2 className="font-display text-lg font-semibold text-[#1C1524]">Learning outcomes</h2>
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {outcomes.map((o) => (
                  <li key={o} className="flex items-start gap-2.5 text-sm text-[#1C1524]">
                    <CheckCircle2 className="h-4 w-4 text-[#520380] mt-0.5 shrink-0" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {course.materials && course.materials.length > 0 && (
            <section className="rounded-xl border border-[#E7E3EC] bg-white p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#1C1524]">Course Materials &amp; Resources</h2>
              <div className="divide-y divide-[#E7E3EC]">
                {course.materials.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="h-4 w-4 text-[#520380] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#1C1524] truncate">{m.title}</div>
                        <div className="text-xs text-[#5C5366]">
                          <span className="uppercase font-semibold">{m.kind}</span>
                          {m.notes ? ` · ${m.notes}` : ''}
                        </div>
                      </div>
                    </div>
                    {isActiveEnrolled && m.url ? (
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#520380] hover:underline shrink-0"
                      >
                        Open <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#5C5366]/50 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#1C1524]">Course curriculum</h2>
              <span className="text-xs text-[#5C5366] tabular-nums">
                {course.modules.length} parts · {course.lessonCount} lessons
              </span>
            </div>
            <div className="mt-4 divide-y divide-[#E7E3EC] rounded-xl border border-[#E7E3EC] bg-white overflow-hidden">
              {course.modules.map((mod) => (
                <div key={mod.id} className="p-5">
                  <h3 className="font-display text-sm font-semibold text-[#520380]">
                    {mod.partLabel} — {mod.title}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {mod.lessons.map((lesson) => {
                      const canOpen = isActiveEnrolled || lesson.isPreview;
                      return (
                        <li
                          key={lesson.id}
                          className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm hover:bg-[#FAF9FC]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {canOpen ? (
                              <PlayCircle className="h-4 w-4 text-[#520380] shrink-0" />
                            ) : (
                              <Lock className="h-4 w-4 text-[#5C5366]/60 shrink-0" />
                            )}
                            <span className="truncate text-[#1C1524]">{lesson.title}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 text-xs text-[#5C5366]">
                            <span className="tabular-nums">{lesson.durationMinutes} min</span>
                            {lesson.isPreview && !isActiveEnrolled && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate({
                                    view: 'dashboard',
                                    tab: 'player',
                                    courseId: course.courseId,
                                    lessonId: lesson.id,
                                  })
                                }
                                className="font-semibold text-[#520380] hover:underline"
                              >
                                Preview
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Enrolment Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#E7E3EC] bg-white overflow-hidden shadow-sm">
            {course.thumbnailUrl && (
              <div className="aspect-[4/3] w-full bg-[#F6F0FA]">
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="h-1 bg-[#FFB025]" />
            <div className="p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-2xl font-bold text-[#1C1524] tabular-nums">
                  {course.isFree ? 'Free' : `AUD $${course.priceAud}`}
                </span>
                <span className="text-xs text-[#5C5366]">Full online access</span>
              </div>

              <div className="space-y-2 text-sm text-[#5C5366] pt-2 border-t border-[#E7E3EC]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> Duration</span>
                  <span className="font-medium text-[#1C1524] tabular-nums">{course.durationWeeks} weeks</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Lessons</span>
                  <span className="font-medium text-[#1C1524] tabular-nums">{course.lessonCount} lessons</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Completion certificate</span>
                  <span className="font-medium text-[#1C1524] tabular-nums">≥ {course.completionThresholdPct || 80}%</span>
                </div>
              </div>

              <button
                type="button"
                disabled={enrolling}
                onClick={handleEnrol}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#520380] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3B025C] transition-colors disabled:opacity-60"
              >
                {enrolling && <Loader2 className="h-4 w-4 animate-spin" />}
                {!course.isFree && !isActiveEnrolled && <QrCode className="h-4 w-4 text-[#FFB025]" />}
                {isActiveEnrolled
                  ? 'Continue Learning'
                  : isPendingProof
                  ? 'Update Payment Proof'
                  : isRejectedProof
                  ? 'Resubmit Payment Proof'
                  : course.isFree
                  ? 'Enrol Now (Free)'
                  : `Scan QR & Pay — AUD $${course.priceAud}`}
              </button>

              {isPendingProof && (
                <div className="rounded-xl border border-[#FFB025]/60 bg-[#FFF8E6] p-3.5 text-xs text-[#1C1524] space-y-2">
                  <p className="font-semibold flex items-center gap-1.5 text-[#520380]">
                    <Clock className="h-3.5 w-3.5" />
                    Pending Admin Verification
                  </p>
                  <p className="text-[#5C5366]">
                    Your payment proof (Ref: <span className="font-mono font-semibold">{enrollment?.paymentRef}</span>) has been received. Course access unlocks automatically once Superadmin approves it.
                  </p>
                  {enrollment?.paymentProofUrl && (
                    <img
                      src={enrollment.paymentProofUrl}
                      alt="Submitted payment proof"
                      className="h-24 w-full object-cover rounded-lg border border-[#E7E3EC]"
                    />
                  )}
                </div>
              )}

              {isRejectedProof && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Payment Proof Rejected
                  </p>
                  <p>{enrollment?.rejectionReason || 'Please upload a clearer receipt image and resubmit.'}</p>
                </div>
              )}

              {!course.isFree && !isActiveEnrolled && !isPendingProof && !isRejectedProof && (
                <p className="text-[11px] text-[#5C5366] text-center leading-relaxed">
                  Scan the SACE payment QR code and upload your payment screenshot. Our Superadmin verifies every transfer before unlocking course access.
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {showQrModal && (
        <QrPaymentModal
          course={course}
          existingEnrollment={enrollment}
          onClose={() => setShowQrModal(false)}
          onSubmitted={refreshUserData}
        />
      )}
    </div>
  );
};
