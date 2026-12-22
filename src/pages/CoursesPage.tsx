import React, { useState, useMemo } from 'react';
import { Search, PlusCircle, ClipboardCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import { SaceBrochureCurveHeader } from '../components/BrochureMotifs';
import { PublishCourseModal } from '../components/PublishCourseModal';

export const CoursesPage: React.FC = () => {
  const { courses, enrollments, assessments, firebaseUser, navigate, refreshUserData, refreshCatalog, showToast } = useApp();
  const [sourceFilter, setSourceFilter] = useState<'all' | 'sace' | 'trainer'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [queryText, setQueryText] = useState('');
  const [showPublishModal, setShowPublishModal] = useState(false);

  const enrolledMap = useMemo(
    () => new Map(enrollments.map((e) => [e.courseId, e])),
    [enrollments]
  );

  const needsAssessment = Boolean(firebaseUser && assessments.length === 0);

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      if (c.approvalStatus !== 'approved') return false;
      if (sourceFilter !== 'all' && c.source !== sourceFilter) return false;
      if (priceFilter === 'free' && !c.isFree) return false;
      if (priceFilter === 'paid' && c.isFree) return false;
      if (queryText.trim()) {
        const q = queryText.toLowerCase();
        const hay = `${c.title} ${c.description} ${c.trainerName} ${c.category || ''} ${c.level}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, sourceFilter, priceFilter, queryText]);

  const handleOpenPublish = () => {
    if (!firebaseUser) {
      showToast('Please sign in or register first to publish a course.', 'info');
      navigate({ view: 'login' });
      return;
    }
    setShowPublishModal(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <SaceBrochureCurveHeader
        eyebrow="SACE & Approved Trainer Catalogue"
        title="All English Courses"
        subtitle="Browse official South Australian College of English institutional programmes alongside approved workshops with live schedules and study resources."
        rightSlot={
          <button
            type="button"
            onClick={handleOpenPublish}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFB025] px-5 py-3 text-sm font-bold text-[#1C1524] hover:bg-[#E09612] transition-colors shadow-sm whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4" />
            Publish Your Course
          </button>
        }
      />

      {needsAssessment && (
        <div className="rounded-xl border border-[#FFB025]/60 bg-[#FFF8E6] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ClipboardCheck className="h-5 w-5 text-[#520380] mt-0.5 shrink-0" />
            <div className="text-sm">
              <strong className="text-[#1C1524]">Complete your English placement assessment first</strong>
              <p className="text-xs text-[#5C5366]">
                Taking the 6-skill placement check helps us align the best courses and daily tasks to your CEFR level.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'assessment' })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            Start Assessment
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search + Interactive filter controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#FAF9FC] border border-[#E7E3EC] p-1">
            {(
              [
                { id: 'all', label: 'All Sources' },
                { id: 'sace', label: 'SACE Institutional' },
                { id: 'trainer', label: 'Independent Trainers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  sourceFilter === tab.id
                    ? 'bg-white text-[#520380] shadow-xs border border-[#E7E3EC]'
                    : 'text-[#5C5366] hover:text-[#1C1524]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[#FAF9FC] border border-[#E7E3EC] p-1">
            {(
              [
                { id: 'all', label: 'All Pricing' },
                { id: 'free', label: 'Free' },
                { id: 'paid', label: 'Paid' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPriceFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  priceFilter === tab.id
                    ? 'bg-white text-[#520380] shadow-xs border border-[#E7E3EC]'
                    : 'text-[#5C5366] hover:text-[#1C1524]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C5366]" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search courses or trainers"
            className="w-full rounded-lg border border-[#E7E3EC] bg-white pl-9 pr-3 py-2 text-sm text-[#1C1524] placeholder:text-[#5C5366]/70 focus:border-[#520380] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#1C1524]">No matching courses</p>
          <p className="mt-1 text-sm text-[#5C5366]">Try clearing your search or switching filters.</p>
          <button
            type="button"
            onClick={() => {
              setSourceFilter('all');
              setPriceFilter('all');
              setQueryText('');
            }}
            className="mt-4 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => {
            const enr = enrolledMap.get(course.courseId);
            const active = Boolean(
              enr && (enr.paymentStatus === 'free' || enr.paymentStatus === 'verified')
            );
            return (
              <CourseCard
                key={course.courseId}
                course={course}
                enrolled={active}
                progressPct={enr?.progressPct}
                onSelect={(courseId) => navigate({ view: 'course-detail', courseId })}
              />
            );
          })}
        </div>
      )}

      {showPublishModal && (
        <PublishCourseModal
          onClose={() => setShowPublishModal(false)}
          onSaved={async () => {
            await refreshUserData();
            await refreshCatalog();
          }}
        />
      )}
    </div>
  );
};
