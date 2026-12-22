import React, { useState } from 'react';
import { BookOpen, Star } from 'lucide-react';
import type { Course } from '../types';

interface CourseCardProps {
  course: Course;
  enrolled?: boolean;
  progressPct?: number;
  onSelect: (courseId: string) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  enrolled = false,
  progressPct,
  onSelect,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article
      onClick={() => onSelect(course.courseId)}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#E7E3EC] bg-white transition-colors hover:border-[#520380]/40 cursor-pointer h-full"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F6F0FA]">
        {course.thumbnailUrl && !imgFailed ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#F6F0FA] px-4 text-center">
            <BookOpen className="h-8 w-8 text-[#520380]/60" />
            <span className="mt-2 text-xs font-medium text-[#520380]">{course.category || 'English Course'}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-[#5C5366]">
          <span className="font-medium text-[#520380]">
            {course.source === 'sace' ? 'SACE Institutional' : 'Approved Trainer'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{course.level}</span>
          {course.rating ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="h-3 w-3 fill-[#FFB025] text-[#FFB025]" />
                {course.rating.toFixed(1)}
              </span>
            </>
          ) : null}
        </div>

        <h3 className="mt-2 font-display text-lg font-semibold text-[#1C1524] leading-snug group-hover:text-[#520380] transition-colors">
          {course.title}
        </h3>
        <p className="mt-1.5 text-sm text-[#5C5366] line-clamp-2 leading-relaxed">
          {course.subtitle || course.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="text-xs text-[#5C5366] truncate">{course.trainerName}</div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#5C5366] tabular-nums">
            <span>{course.durationWeeks} weeks</span>
            <span aria-hidden="true">·</span>
            <span>{course.lessonCount} lessons</span>
          </div>

          {enrolled && progressPct !== undefined && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-[#5C5366] tabular-nums">
                <span>Course progress</span>
                <span className="font-semibold text-[#520380]">{progressPct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F6F0FA]">
                <div
                  className="h-full rounded-full bg-[#520380] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-[#E7E3EC] flex items-center justify-between gap-3">
            <span className="font-display text-base font-bold text-[#1C1524] tabular-nums">
              {course.isFree ? 'Free' : `AUD $${course.priceAud}`}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(course.courseId);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                enrolled
                  ? 'bg-[#F6F0FA] text-[#520380] hover:bg-[#520380] hover:text-white'
                  : 'bg-[#520380] text-white hover:bg-[#3B025C]'
              }`}
            >
              {enrolled ? 'Continue' : 'View & Enrol'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
