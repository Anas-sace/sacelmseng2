import React, { useState } from 'react';
import { X, Plus, Trash2, Send, Calendar, FileText, Loader2 } from 'lucide-react';
import type { Course, CourseMaterial } from '../types';
import { saveCourseToFirestore, logUserActivity } from '../lib/store';
import { makeSafeId } from '../lib/firebase';
import { IMG_GENERAL, IMG_BUSINESS, IMG_IELTS, IMG_PTE, IMG_PRONUNCIATION } from '../data/catalog';
import { useApp } from '../context/AppContext';

const THUMB_PRESETS = [
  { label: 'General English', url: IMG_GENERAL },
  { label: 'Business English', url: IMG_BUSINESS },
  { label: 'IELTS Prep', url: IMG_IELTS },
  { label: 'PTE Prep', url: IMG_PTE },
  { label: 'Pronunciation Lab', url: IMG_PRONUNCIATION },
];

export const PublishCourseModal: React.FC<{
  editingCourse?: Course | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}> = ({ editingCourse, onClose, onSaved }) => {
  const { firebaseUser, profile, showToast, triggerAchievement } = useApp();

  const [title, setTitle] = useState(editingCourse?.title || '');
  const [subtitle, setSubtitle] = useState(editingCourse?.subtitle || '');
  const [description, setDescription] = useState(editingCourse?.description || '');
  const [category, setCategory] = useState(editingCourse?.category || 'Speaking & Fluency');
  const [level, setLevel] = useState(editingCourse?.level || 'B1 – B2');
  const [durationWeeks, setDurationWeeks] = useState(editingCourse?.durationWeeks || 4);
  const [priceAud, setPriceAud] = useState(editingCourse?.priceAud || 0);
  const [thumbnailUrl, setThumbnailUrl] = useState(editingCourse?.thumbnailUrl || IMG_GENERAL);
  const [outcomes, setOutcomes] = useState(
    editingCourse?.outcomes || 'Build real-world speaking confidence\nMaster practical grammar and vocabulary'
  );
  const [scheduleDate, setScheduleDate] = useState(
    editingCourse?.scheduleDate || new Date().toISOString().slice(0, 10)
  );
  const [scheduleTime, setScheduleTime] = useState(editingCourse?.scheduleTime || '18:00');
  const [scheduleTimezone, setScheduleTimezone] = useState(
    editingCourse?.scheduleTimezone || 'ACST (Adelaide, UTC+9:30)'
  );
  const [firstLessonTitle, setFirstLessonTitle] = useState(
    editingCourse?.modules?.[0]?.lessons?.[0]?.title || 'Module 1: Orientation & Core Concepts'
  );
  const [materials, setMaterials] = useState<CourseMaterial[]>(
    editingCourse?.materials?.length
      ? editingCourse.materials
      : [
          {
            id: makeSafeId('mat'),
            title: 'Course Syllabus & Study Guide',
            kind: 'pdf',
            url: '',
            notes: 'Downloadable lesson overview and weekly checklist.',
          },
        ]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addMaterial = () => {
    setMaterials((prev) => [
      ...prev,
      { id: makeSafeId('mat'), title: '', kind: 'pdf', url: '', notes: '' },
    ]);
  };

  const updateMaterial = (id: string, patch: Partial<CourseMaterial>) => {
    setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeMaterial = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSave = async (approvalStatus: 'draft' | 'pending') => {
    if (!firebaseUser) {
      showToast('Please sign in to publish a course.', 'info');
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 10) {
      setError('Please enter a course title (min 3 characters) and a clear description (min 10 characters).');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const cleanMaterials = materials.filter((m) => m.title.trim());
      const courseId = editingCourse?.courseId || makeSafeId('trc');
      const isNew = !editingCourse;

      const modules = editingCourse?.modules?.length
        ? editingCourse.modules
        : [
            {
              id: makeSafeId('mod'),
              partLabel: 'Part 1',
              title: 'Core Foundations & Live Sessions',
              lessons: [
                {
                  id: makeSafeId('les'),
                  title: firstLessonTitle.trim() || 'Introduction & Overview',
                  durationMinutes: 30,
                  type: 'video' as const,
                  isPreview: true,
                  summary: subtitle.trim() || description.trim().slice(0, 140),
                  notes: description.trim(),
                  resources: cleanMaterials.map((m) => ({
                    label: m.title,
                    kind: m.kind.toUpperCase(),
                    content: [m.url ? `Link: ${m.url}` : '', m.notes || ''].filter(Boolean).join('\n') || m.title,
                  })),
                  classworkPrompt: 'Share your main goal for this course in 3–4 sentences.',
                },
              ],
            },
          ];

      await saveCourseToFirestore(
        {
          courseId,
          title: title.trim(),
          subtitle: subtitle.trim() || description.trim().slice(0, 120),
          description: description.trim(),
          source: editingCourse?.source || 'trainer',
          ownerUid: editingCourse?.ownerUid || firebaseUser.uid,
          trainerName:
            editingCourse?.trainerName ||
            `${profile?.fullName || firebaseUser.displayName || 'SACE Contributor'}`,
          category: category.trim(),
          level: level.trim(),
          durationWeeks: Math.max(1, Number(durationWeeks) || 4),
          lessonCount: Math.max(1, modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)),
          priceAud: Math.max(0, Number(priceAud) || 0),
          isFree: Number(priceAud) <= 0,
          thumbnailUrl: thumbnailUrl.trim() || IMG_GENERAL,
          approvalStatus,
          completionThresholdPct: editingCourse?.completionThresholdPct || 80,
          outcomes: outcomes.trim(),
          scheduleDate,
          scheduleTime,
          scheduleTimezone,
          materials: cleanMaterials,
          modules,
        },
        isNew
      );

      await logUserActivity({
        userId: firebaseUser.uid,
        userName: profile?.fullName || firebaseUser.displayName || '',
        userEmail: profile?.email || firebaseUser.email || '',
        action: isNew ? 'Submitted Course for Approval' : 'Updated Published Course',
        category: 'publish',
        details: `${isNew ? 'Submitted' : 'Updated'} "${title.trim()}" (${approvalStatus}) scheduled ${scheduleDate} ${scheduleTime}.`,
        targetId: courseId,
      });

      await onSaved();
      if (approvalStatus === 'pending') {
        triggerAchievement({
          title: isNew ? 'Course Sent for Admin Approval!' : 'Course Update Submitted!',
          subtitle: `"${title.trim()}" with ${cleanMaterials.length} material(s) is now in the SACE Admin review queue.`,
          badgeLabel: 'Creator Milestone',
          tone: 'purple',
        });
      } else {
        showToast('Course saved as draft.', 'success');
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1524]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white border border-[#E7E3EC] shadow-2xl overflow-hidden my-6">
        <div className="bg-[#520380] px-6 py-4 text-white flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">
              {editingCourse ? 'Edit Your Course' : 'Publish Your Course'}
            </h2>
            <p className="text-xs text-white/80">
              Add course details, materials, resources, and start date/time. All courses are reviewed by SACE Admin before going live.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center shrink-0"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-[3px] w-full bg-[#FFB025]" />

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Basics */}
          <div className="space-y-4">
            <h3 className="font-display text-sm font-bold text-[#520380]">1. Course Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Course Title *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Conversational Australian English"
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Short Tagline / Subtitle</label>
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Practical weekly speaking workshops"
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm focus:border-[#520380] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Full Course Description *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what learners will study, who it suits, and how lessons are delivered..."
                className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm focus:border-[#520380] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] bg-white px-2.5 py-2 text-xs"
                >
                  <option>Speaking &amp; Fluency</option>
                  <option>General English</option>
                  <option>IELTS Preparation</option>
                  <option>PTE Preparation</option>
                  <option>Business English</option>
                  <option>Pronunciation</option>
                  <option>Grammar &amp; Writing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">CEFR Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] bg-white px-2.5 py-2 text-xs"
                >
                  <option>A1 – A2</option>
                  <option>B1 – B2</option>
                  <option>B2 – C1</option>
                  <option>C1 – C2</option>
                  <option>All Levels</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Duration (weeks)</label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Fee (AUD, 0 = Free)</label>
                <input
                  type="number"
                  min={0}
                  value={priceAud}
                  onChange={(e) => setPriceAud(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            {!editingCourse && (
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">First Lesson Title</label>
                <input
                  value={firstLessonTitle}
                  onChange={(e) => setFirstLessonTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Learning Outcomes (one per line)</label>
              <textarea
                rows={2}
                value={outcomes}
                onChange={(e) => setOutcomes(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] p-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1.5">Cover Image Preset</label>
              <div className="flex flex-wrap gap-2">
                {THUMB_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setThumbnailUrl(p.url)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      thumbnailUrl === p.url
                        ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]'
                        : 'border-[#E7E3EC] text-[#5C5366]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Schedule Date & Time */}
          <div className="pt-4 border-t border-[#E7E3EC] space-y-3">
            <h3 className="font-display text-sm font-bold text-[#520380] inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#FFB025]" />
              2. Schedule Date &amp; Time
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Start Date</label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Session Time</label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C5366] mb-1">Timezone</label>
                <select
                  value={scheduleTimezone}
                  onChange={(e) => setScheduleTimezone(e.target.value)}
                  className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3 py-2 text-sm"
                >
                  <option>ACST (Adelaide, UTC+9:30)</option>
                  <option>AEST (Sydney/Melbourne, UTC+10)</option>
                  <option>AWST (Perth, UTC+8)</option>
                  <option>IST (India, UTC+5:30)</option>
                  <option>UTC (Global)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Materials & Resources */}
          <div className="pt-4 border-t border-[#E7E3EC] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#520380] inline-flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-[#FFB025]" />
                3. Course Materials &amp; Resources
              </h3>
              <button
                type="button"
                onClick={addMaterial}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F6F0FA] px-3 py-1.5 text-xs font-semibold text-[#520380] hover:bg-[#520380] hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> Add Resource
              </button>
            </div>

            <div className="space-y-3">
              {materials.map((mat, idx) => (
                <div
                  key={mat.id}
                  className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#5C5366]">
                      Resource #{idx + 1}
                    </span>
                    {materials.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMaterial(mat.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Remove material"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      value={mat.title}
                      onChange={(e) => updateMaterial(mat.id, { title: e.target.value })}
                      placeholder="Resource title (e.g. Week 1 Slides)"
                      className="sm:col-span-2 rounded-lg border border-[#E7E3EC] bg-white px-3 py-1.5 text-xs"
                    />
                    <select
                      value={mat.kind}
                      onChange={(e) =>
                        updateMaterial(mat.id, { kind: e.target.value as CourseMaterial['kind'] })
                      }
                      className="rounded-lg border border-[#E7E3EC] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="pdf">PDF Handout</option>
                      <option value="video">Recorded Video</option>
                      <option value="slides">Presentation Slides</option>
                      <option value="document">Study Document</option>
                      <option value="audio">Audio Clip</option>
                      <option value="worksheet">Worksheet / Quiz</option>
                      <option value="link">External Link</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      value={mat.url || ''}
                      onChange={(e) => updateMaterial(mat.id, { url: e.target.value })}
                      placeholder="Resource URL (Google Drive, YouTube, PDF link...)"
                      className="rounded-lg border border-[#E7E3EC] bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      value={mat.notes || ''}
                      onChange={(e) => updateMaterial(mat.id, { notes: e.target.value })}
                      placeholder="Short note / instructions for students"
                      className="rounded-lg border border-[#E7E3EC] bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#E7E3EC] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#5C5366]"
            >
              Cancel
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="rounded-lg border border-[#E7E3EC] bg-white px-4 py-2 text-xs font-semibold text-[#1C1524] hover:bg-[#FAF9FC]"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('pending')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {editingCourse ? 'Update & Send for Approval' : 'Submit for Admin Approval'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
