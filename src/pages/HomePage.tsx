import React from 'react';
import { ArrowRight, BookOpen, Calendar, Award, Mic, FileCheck, PlusCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HERO_IMAGE } from '../data/catalog';
import { CourseCard } from '../components/CourseCard';
import { SaceCricosEmblem } from '../components/BrandMark';
import {
  SaceDualBar,
  SaceQuoteBubbles,
  SaceSectionHeading,
  SaceSkylineAccent,
  SaceEnrolStepsBand,
} from '../components/BrochureMotifs';

export const HomePage: React.FC = () => {
  const { navigate, courses, enrollments } = useApp();

  const saceCourses = courses.filter((c) => c.source === 'sace' && c.approvalStatus === 'approved');
  const trainerCourses = courses.filter((c) => c.source === 'trainer' && c.approvalStatus === 'approved');

  const enrolledMap = new Map(enrollments.map((e) => [e.courseId, e]));

  return (
    <div>
      {/* ─── BROCHURE PAGE 1 COVER-INSPIRED HERO ─────────────────────────── */}
      <section className="relative bg-white overflow-hidden">
        {/* Bold Deep SACE Purple Top Cover Zone */}
        <div className="relative bg-[#520380] text-white pt-10 pb-28 sm:pt-14 sm:pb-36 lg:pt-16 lg:pb-44">
          {/* Sweeping Golden Right Quarter-Circle Accent (Brochure Pages 2–11) */}
          <div
            className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[#E8A322]/90"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full border-2 border-white/15"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-5 animate-sace-fade-up">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/12 border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-[#FFB025]">
                  <span className="h-2 w-2 rounded-full bg-[#FFB025]" />
                  <span>Established 1987 · Adelaide &amp; Online · CRICOS 00094M</span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-light tracking-tight leading-[1.08] text-white">
                  South Australian<br />
                  <span className="font-bold">College of English</span>
                </h1>

                <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl">
                  Assess your English across six rigorous skills, enrol in official SACE and
                  approved trainer courses, follow course-aligned daily tasks, sit three-level
                  IELTS &amp; PTE mock exams, and earn QR-verified PDF certificates.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'assessment' })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#E8A322] px-6 py-3.5 text-sm font-bold text-[#1C1524] hover:bg-[#FFB025] transition-all shadow-md whitespace-nowrap shrink-0"
                  >
                    Take Free Assessment
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'courses' })}
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-white/75 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white hover:text-[#520380] transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Courses
                  </button>
                </div>
              </div>

              {/* Brochure Page 1 Signature Double Rounded-Top Arch Photo Frame */}
              <div className="lg:col-span-6 relative lg:translate-y-24 z-20">
                <div className="relative mx-auto max-w-xl lg:max-w-none">
                  {/* Overlapping left smaller arch accent matching brochure cover */}
                  <div
                    className="pointer-events-none absolute -top-5 -left-5 h-44 w-44 rounded-t-full border-2 border-white/90 hidden sm:block z-30"
                    aria-hidden="true"
                  />
                  {/* Main double-arch masked campus image */}
                  <div className="relative h-[300px] sm:h-[380px] lg:h-[430px] overflow-hidden rounded-tl-[9rem] rounded-tr-[11rem] rounded-br-[1rem] rounded-bl-[1rem] border-[5px] border-white shadow-2xl bg-[#FAF8FC]">
                    <img
                      src={HERO_IMAGE}
                      alt="Students collaborating at South Australian College of English in Adelaide"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    {/* Crisp inner brochure hairline stroke */}
                    <div
                      className="pointer-events-none absolute inset-4 rounded-tl-[8rem] rounded-tr-[10rem] border border-white/80"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Subtle floating CRICOS seal badge on white frame corner */}
                  <div className="hidden sm:flex absolute -bottom-5 -right-3 z-30 items-center gap-3 rounded-2xl bg-white border border-[#E4DCEB] shadow-lg px-4 py-2.5">
                    <SaceCricosEmblem className="h-12 w-auto object-contain" />
                    <div className="text-xs leading-tight pr-1">
                      <div className="font-display font-bold text-[#520380]">30+ Nationalities</div>
                      <div className="text-[11px] text-[#5C5366]">47 Waymouth St, Adelaide</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* White Lower Hero Seam with FULL-WIDTH Enlarged Brochure Tagline Graphic */}
        <div className="relative z-10 bg-white pt-10 sm:pt-16 lg:pt-24 pb-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <img
              src="/assets/aistudio/Australian_Exp_line_with_Chaticon_de8cdbce.png"
              alt="The Australian Experience of a Lifetime"
              className="w-full h-auto object-contain select-none"
            />
          </div>
          <div className="mt-8">
            <SaceSkylineAccent />
          </div>
        </div>
      </section>

      {/* Featured SACE Institutional Courses */}
      <section className="py-16 lg:py-20 bg-[#FAF8FC] border-y border-[#E4DCEB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <SaceSectionHeading
              title="Featured SACE courses"
              subtitle="Official curriculum taught by South Australian College of English faculty across General English, IELTS Academic, and PTE Academic."
            />
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="text-sm font-semibold text-[#520380] hover:underline whitespace-nowrap shrink-0"
            >
              View all courses →
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {saceCourses.slice(0, 3).map((course) => {
              const enr = enrolledMap.get(course.courseId);
              return (
                <CourseCard
                  key={course.courseId}
                  course={course}
                  enrolled={Boolean(enr && (enr.paymentStatus === 'free' || enr.paymentStatus === 'verified'))}
                  progressPct={enr?.progressPct}
                  onSelect={(courseId) => navigate({ view: 'course-detail', courseId })}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Brochure Page 12 Iconic Golden "How to enrol at SACE" Band */}
      <SaceEnrolStepsBand onStart={() => navigate({ view: 'assessment' })} />

      {/* Practice Lab & IELTS/PTE Brochure Split */}
      <section className="py-16 lg:py-20 bg-white border-b border-[#E4DCEB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-6">
              <SaceSectionHeading
                title="Precision English Practice Lab"
                subtitle="High-rigour daily training across Easy, Medium, and High levels with direct links from your planner."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: Mic, title: 'Talk, Speak & Pronunciation', text: 'Role-play Adelaide cafes, interviews & academic tutorials with strict fluency and word-match scoring.' },
                  { icon: BookOpen, title: 'Read, Listen & Grammar', text: 'Dense CEFR-tiered passages, lecture briefings, nuanced grammar traps, and thorough explanations.' },
                  { icon: Calendar, title: 'Course-Aligned Planner', text: 'Every daily task links straight to your next uncompleted course lesson or Practice Lab drill.' },
                  { icon: Award, title: 'Achievements & PDF Certs', text: 'Celebrate milestones with badges and download QR-verified PDF certificates bearing official SACE seals.' },
                ].map(({ icon: Icon, title, text }) => (
                  <div
                    key={title}
                    className="rounded-xl border border-[#E4DCEB] p-5 bg-white hover:border-[#520380]/40 hover:shadow-sm transition-all"
                  >
                    <div className="h-9 w-9 rounded-lg bg-[#F6F0FA] flex items-center justify-center">
                      <Icon className="h-5 w-5 text-[#520380]" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#1C1524]">{title}</h3>
                    <p className="mt-1.5 text-sm text-[#5C5366] leading-relaxed">{text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 relative overflow-hidden flex flex-col justify-between rounded-2xl bg-[#520380] p-8 text-white shadow-lg">
              <div
                className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#E8A322]"
                aria-hidden="true"
              />
              <div className="relative z-10">
                <FileCheck className="h-7 w-7 text-[#FFB025]" />
                <h2 className="mt-4 font-display text-2xl font-bold tracking-tight">
                  IELTS &amp; PTE Mock Exam Centre
                </h2>
                <p className="mt-3 text-sm text-white/90 leading-relaxed">
                  Choose from three demanding difficulty tiers — <strong>Easy (Foundation)</strong>,{' '}
                  <strong>Medium (Standard)</strong>, and <strong>High (Intensive)</strong> — with
                  multi-item Listening, dense Academic Reading, Writing essays, and Speaking tasks.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-md bg-white/15 px-2.5 py-1 text-white">Easy · Band 5–5.5</span>
                  <span className="rounded-md bg-white/15 px-2.5 py-1 text-white">Medium · Band 6–6.5</span>
                  <span className="rounded-md bg-[#E8A322] px-2.5 py-1 text-[#1C1524]">High · Band 7.5–8.5</span>
                </div>
                <p className="mt-4 text-xs text-[#FFB025]">
                  All mock scores are clearly marked as study estimates, never official exam results.
                </p>
              </div>
              <div className="relative z-10 mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ view: 'ielts-info' })}
                  className="rounded-xl bg-[#E8A322] px-5 py-2.5 text-sm font-semibold text-[#1C1524] hover:bg-[#FFB025] transition-colors whitespace-nowrap shrink-0"
                >
                  IELTS Prep
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'pte-info' })}
                  className="rounded-xl border border-white/35 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  PTE Prep
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Approved Trainer Courses + Publish CTA */}
      <section className="py-16 lg:py-20 bg-[#FAF8FC] border-b border-[#E4DCEB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <SaceSectionHeading
              title="Approved trainer courses"
              subtitle="Specialist workshops created by independent English trainers and approved by SACE Admin prior to publication."
            />
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => navigate({ view: 'courses' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3E0261]"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Publish Your Course
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'trainers' })}
                className="text-sm font-semibold text-[#520380] hover:underline whitespace-nowrap"
              >
                Meet our trainers
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {trainerCourses.slice(0, 2).map((course) => {
              const enr = enrolledMap.get(course.courseId);
              return (
                <CourseCard
                  key={course.courseId}
                  course={course}
                  enrolled={Boolean(enr && (enr.paymentStatus === 'free' || enr.paymentStatus === 'verified'))}
                  progressPct={enr?.progressPct}
                  onSelect={(courseId) => navigate({ view: 'course-detail', courseId })}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose SACE (Brochure Page 5 Accreditation & Emblem) */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 space-y-8">
              <SaceSectionHeading
                title="Why Choose SACE?"
                subtitle="Established in 1987, SACE Adelaide is a leader in English language training, examination preparation, and direct university pathways."
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-[#E4DCEB]">
                <div>
                  <div className="font-display text-3xl font-bold text-[#520380] tabular-nums">38+ yrs</div>
                  <p className="mt-2 text-sm text-[#5C5366] leading-relaxed">
                    Operating at Woodards House in Adelaide since 1987 with students from over 30 countries.
                  </p>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-[#520380] tabular-nums">ASQA &amp; NEAS</div>
                  <p className="mt-2 text-sm text-[#5C5366] leading-relaxed">
                    Nationally regulated quality assurance plus authorised Cambridge ESOL and TOEIC test centre heritage.
                  </p>
                </div>
                <div>
                  <div className="font-display text-3xl font-bold text-[#520380] tabular-nums">Direct Entry</div>
                  <p className="mt-2 text-sm text-[#5C5366] leading-relaxed">
                    Academic preparation pathways bridging to Flinders University, TAFE SA, VET colleges, and Australian careers.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-[#E4DCEB] bg-[#FAF8FC] p-8 text-center">
              <SaceCricosEmblem className="h-32 w-auto object-contain" />
              <p className="mt-4 text-xs text-[#5C5366] leading-relaxed max-w-xs">
                Official Commonwealth Register of Institutions and Courses for Overseas Students provider crest.
              </p>
            </div>
          </div>

          <div className="mt-12 relative overflow-hidden rounded-2xl border border-[#E4DCEB] bg-[#F6F0FA] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <SaceQuoteBubbles size="md" className="hidden sm:block" />
              <div>
                <h3 className="font-display text-xl font-bold text-[#520380]">
                  Ready to test your true English level?
                </h3>
                <p className="mt-1 text-sm text-[#5C5366]">
                  Complete our rigorous 6-skill placement assessment now and link results automatically to your profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'assessment' })}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#520380] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3E0261] whitespace-nowrap shrink-0"
            >
              Start Assessment
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
      <SaceDualBar />
    </div>
  );
};
