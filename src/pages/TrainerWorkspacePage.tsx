import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Plus, Send, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  fetchMyTrainerProfile,
  saveTrainerProfile,
  fetchTrainerOwnedCourses,
  saveCourseToFirestore,
} from '../lib/store';
import { makeSafeId } from '../lib/firebase';
import { IMG_GENERAL } from '../data/catalog';
import type { Course, TrainerProfile } from '../types';

export const TrainerWorkspacePage: React.FC = () => {
  const { firebaseUser, profile, navigate, showToast, refreshCatalog } = useApp();
  const [trainerDoc, setTrainerDoc] = useState<TrainerProfile | null>(null);
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  // Trainer profile form
  const [displayName, setDisplayName] = useState(profile?.fullName || '');
  const [title, setTitle] = useState('Independent English Trainer');
  const [bio, setBio] = useState('');
  const [specialties, setSpecialties] = useState('Speaking, Pronunciation, IELTS');
  const [years, setYears] = useState(5);
  const [qualifications, setQualifications] = useState('CELTA / TESOL');
  const [savingProfile, setSavingProfile] = useState(false);

  // Course creation form
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cLevel, setCLevel] = useState('B1 – B2');
  const [cCategory, setCCategory] = useState('Speaking');
  const [cWeeks, setCWeeks] = useState(4);
  const [cPrice, setCPrice] = useState(0);
  const [cLesson1, setCLesson1] = useState('Module 1: Core Strategies & Speaking Confidence');
  const [savingCourse, setSavingCourse] = useState(false);

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [tp, cs] = await Promise.all([
        fetchMyTrainerProfile(firebaseUser.uid),
        fetchTrainerOwnedCourses(firebaseUser.uid),
      ]);
      setTrainerDoc(tp);
      if (tp) {
        setDisplayName(tp.displayName);
        setTitle(tp.title);
        setBio(tp.bio);
        setSpecialties(tp.specialties || '');
        setYears(tp.experienceYears || 5);
        setQualifications(tp.qualifications || '');
      }
      setMyCourses(cs);
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C1524]">Trainer Workspace</h1>
        <p className="mt-2 text-sm text-[#5C5366]">Please sign in to create a trainer profile and submit courses for SACE review.</p>
        <button
          type="button"
          onClick={() => navigate({ view: 'login' })}
          className="mt-5 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSaveTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const isNew = !trainerDoc;
      await saveTrainerProfile(
        {
          trainerId: trainerDoc?.trainerId || makeSafeId('tr'),
          ownerUid: firebaseUser.uid,
          displayName: displayName.trim(),
          title: title.trim(),
          bio: bio.trim() || 'English specialist trainer.',
          specialties: specialties.trim(),
          experienceYears: Number(years) || 1,
          qualifications: qualifications.trim(),
          verificationStatus: trainerDoc?.verificationStatus || 'pending',
          isInstitutional: false,
        },
        isNew
      );
      showToast(
        isNew ? 'Trainer profile submitted for SACE verification.' : 'Trainer profile updated.',
        'success'
      );
      await loadData();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateCourse = async (status: 'draft' | 'pending') => {
    if (!cTitle.trim() || !cDesc.trim()) {
      showToast('Please enter a course title and description.', 'error');
      return;
    }
    setSavingCourse(true);
    try {
      const courseId = makeSafeId('trc');
      await saveCourseToFirestore(
        {
          courseId,
          title: cTitle.trim(),
          subtitle: cDesc.trim().slice(0, 120),
          description: cDesc.trim(),
          source: 'trainer',
          ownerUid: firebaseUser.uid,
          trainerName: `${trainerDoc?.displayName || profile?.fullName || 'Trainer'} · Independent Trainer`,
          category: cCategory,
          level: cLevel,
          durationWeeks: Number(cWeeks) || 4,
          lessonCount: 1,
          priceAud: Math.max(0, Number(cPrice) || 0),
          isFree: Number(cPrice) <= 0,
          thumbnailUrl: IMG_GENERAL,
          approvalStatus: status,
          completionThresholdPct: 80,
          outcomes: 'Build practical fluency\nApply structured English strategies',
          modules: [
            {
              id: makeSafeId('mod'),
              partLabel: 'Part 1',
              title: 'Core Foundations',
              lessons: [
                {
                  id: makeSafeId('les'),
                  title: cLesson1.trim() || 'Introduction',
                  durationMinutes: 20,
                  type: 'video',
                  isPreview: true,
                  summary: 'Trainer-authored foundational lesson.',
                  notes: cDesc.trim(),
                  resources: [],
                  classworkPrompt: 'Write a 3-sentence reflection after completing this lesson.',
                },
              ],
            },
          ],
        },
        true
      );
      setCTitle('');
      setCDesc('');
      showToast(
        status === 'pending'
          ? 'Course submitted for SACE approval.'
          : 'Course saved as draft.',
        'success'
      );
      await loadData();
      await refreshCatalog();
    } finally {
      setSavingCourse(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9FC]">
      <header className="border-b border-[#E7E3EC] bg-white px-4 sm:px-8 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard', tab: 'home' })}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C5366] hover:text-[#520380]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>
        <span className="font-display text-sm font-bold text-[#520380]">Trainer Workspace</span>
      </header>

      <div className="mx-auto max-w-5xl px-4 sm:px-8 py-10 space-y-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C1524]">
            Independent Trainer Workspace
          </h1>
          <p className="mt-1 text-sm text-[#5C5366]">
            Trainer verification and course approval are reviewed separately by SACE administrators
            before your courses appear publicly.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#5C5366] flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace...
          </div>
        ) : (
          <>
            {/* Trainer Verification Profile */}
            <section className="rounded-xl border border-[#E7E3EC] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#1C1524]">
                  1. Trainer Public Profile &amp; Verification
                </h2>
                <span className="text-xs font-semibold text-[#520380] capitalize">
                  Status: {trainerDoc?.verificationStatus || 'Not submitted'}
                </span>
              </div>
              <form onSubmit={handleSaveTrainer} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Display name</label>
                    <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Headline / Role</label>
                    <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Specialties</label>
                    <input value={specialties} onChange={(e) => setSpecialties(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Qualifications</label>
                    <input value={qualifications} onChange={(e) => setQualifications(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C5366] mb-1">Experience (years)</label>
                    <input type="number" min={0} max={60} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">Public Bio (do not include private email or phone)</label>
                  <textarea rows={3} required value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm" />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-lg bg-[#520380] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C]"
                >
                  {savingProfile ? 'Saving...' : trainerDoc ? 'Update Profile' : 'Submit Profile for Verification'}
                </button>
              </form>
            </section>

            {/* Create & Submit Course */}
            <section className="rounded-xl border border-[#E7E3EC] bg-white p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1C1524]">
                2. Create a New Course
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">Course title</label>
                  <input value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="e.g. Everyday Workplace Speaking" className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">First Lesson Title</label>
                  <input value={cLesson1} onChange={(e) => setCLesson1(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Course description</label>
                <textarea rows={3} value={cDesc} onChange={(e) => setCDesc(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">Category</label>
                  <input value={cCategory} onChange={(e) => setCCategory(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">CEFR Level</label>
                  <input value={cLevel} onChange={(e) => setCLevel(e.target.value)} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">Duration (weeks)</label>
                  <input type="number" min={1} max={52} value={cWeeks} onChange={(e) => setCWeeks(Number(e.target.value))} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5C5366] mb-1">Price (AUD, 0 = Free)</label>
                  <input type="number" min={0} value={cPrice} onChange={(e) => setCPrice(Number(e.target.value))} className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums" />
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={savingCourse}
                  onClick={() => handleCreateCourse('draft')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#1C1524]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={savingCourse}
                  onClick={() => handleCreateCourse('pending')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B025C]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for SACE Approval
                </button>
              </div>
            </section>

            {/* Owned Courses */}
            <section className="rounded-xl border border-[#E7E3EC] bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-[#1C1524]">My Submitted Courses</h2>
              {myCourses.length === 0 ? (
                <p className="mt-2 text-sm text-[#5C5366]">You have not created any courses yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-[#E7E3EC]">
                  {myCourses.map((c) => (
                    <div key={c.courseId} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[#1C1524]">{c.title}</div>
                        <div className="text-xs text-[#5C5366] tabular-nums">
                          {c.isFree ? 'Free' : `AUD $${c.priceAud}`} · {c.level} · {c.durationWeeks} weeks
                        </div>
                      </div>
                      <span className="text-xs font-semibold capitalize text-[#520380]">
                        {c.approvalStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};
