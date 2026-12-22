import React from 'react';

/** Signature SACE brochure dual horizontal rule: thin gold line above thicker purple bar. */
export const SaceDualBar: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full flex flex-col gap-1.5 ${className}`} aria-hidden="true">
    <div className="h-[5px] w-full bg-[#E8A322]" />
    <div className="h-[11px] w-full bg-[#520380]" />
  </div>
);

/** Signature overlapping yellow & purple speech-bubble quotation mark motif from the SACE brochure. */
export const SaceQuoteBubbles: React.FC<{ size?: 'sm' | 'md' | 'lg'; className?: string }> = ({
  size = 'md',
  className = '',
}) => {
  const dims =
    size === 'sm' ? 'w-16 h-11' : size === 'lg' ? 'w-32 h-22' : 'w-24 h-16';
  return (
    <svg
      viewBox="0 0 120 82"
      className={`${dims} shrink-0 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Purple larger speech bubble */}
      <path
        d="M68 4C43.7 4 24 23.7 24 48v30h44c24.3 0 44-19.7 44-44S92.3 4 68 4z"
        fill="#520380"
      />
      {/* Overlapping golden yellow speech bubble */}
      <path
        d="M36 22C17.2 22 2 37.2 2 56v22h34c18.8 0 34-15.2 34-34S54.8 22 36 22z"
        fill="#FFB025"
        fillOpacity="0.95"
      />
      {/* Left double quote mark */}
      <path
        d="M21 56h5v6h-5v-6zm0 0c0-4 2-6.5 5-7.5l.8 2c-1.8.8-2.6 2-2.6 3.5H21zm9 0h5v6h-5v-6zm0 0c0-4 2-6.5 5-7.5l.8 2c-1.8.8-2.6 2-2.6 3.5H30z"
        fill="#FFFFFF"
      />
      {/* Right double quote mark */}
      <path
        d="M84 52h5v6h-5v-6zm5 6c0 4-2 6.5-5 7.5l-.8-2c1.8-.8 2.6-2 2.6-3.5H89zm4-6h5v6h-5v-6zm5 6c0 4-2 6.5-5 7.5l-.8-2c1.8-.8 2.6-2 2.6-3.5H98z"
        fill="#FFFFFF"
      />
    </svg>
  );
};

/** Exact Brochure-style sweeping inner page header banner (deep purple left curve overlapping golden right circle). */
export const SaceBrochureCurveHeader: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, rightSlot }) => (
  <div className="relative overflow-hidden rounded-2xl bg-[#520380] text-white shadow-sm">
    {/* Sweeping golden right circle (pages 2–11 exact brochure motif) */}
    <div
      className="pointer-events-none absolute -top-24 -right-12 h-72 w-72 sm:h-80 sm:w-80 rounded-full bg-[#E8A322]"
      aria-hidden="true"
    />
    <div
      className="pointer-events-none absolute -top-10 -right-28 h-64 w-64 rounded-full bg-[#FFB025]/55"
      aria-hidden="true"
    />
    {/* Subtle overlapping brochure white line arch */}
    <div
      className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full border border-white/25"
      aria-hidden="true"
    />
    <div
      className="pointer-events-none absolute -bottom-20 left-[30%] h-40 w-40 rounded-full border border-white/15"
      aria-hidden="true"
    />
    <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="font-display text-sm sm:text-base font-light uppercase tracking-[0.14em] text-white/90">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2.5 text-sm text-white/85 leading-relaxed">{subtitle}</p>
        )}
      </div>
      {rightSlot && <div className="shrink-0 relative z-10">{rightSlot}</div>}
    </div>
    <div className="h-[5px] w-full bg-[#E8A322]" />
  </div>
);

/** Brochure-styled section heading with crisp purple & gold dual underline. */
export const SaceSectionHeading: React.FC<{
  title: string;
  subtitle?: string;
  className?: string;
}> = ({ title, subtitle, className = '' }) => (
  <div className={className}>
    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#520380]">
      {title}
    </h2>
    <div className="mt-2 flex items-center gap-1" aria-hidden="true">
      <span className="h-[4px] w-16 bg-[#520380]" />
      <span className="h-[4px] w-8 bg-[#E8A322]" />
    </div>
    {subtitle && (
      <p className="mt-2.5 text-sm text-[#5C5366] max-w-2xl leading-relaxed">{subtitle}</p>
    )}
  </div>
);

/** Brochure Page 12 iconic golden "How to enrol at SACE" band with oversized light step numbers & line-art speech bubbles. */
export const SaceEnrolStepsBand: React.FC<{
  onStart?: () => void;
}> = ({ onStart }) => {
  const steps = [
    {
      num: '1',
      text: 'Create your student account and complete quick onboarding to set your study goals, target exam, and learning schedule.',
    },
    {
      num: '2',
      text: 'Take the free rigorous six-skill English Proficiency Assessment to receive an instant CEFR estimate across Grammar, Vocabulary, Reading, Listening, Writing, and Speaking.',
    },
    {
      num: '3',
      text: 'Browse SACE institutional programmes and approved trainer courses matched to your level, then select Enrol.',
    },
    {
      num: '4',
      text: 'For paid courses, scan the official SACE payment QR code and upload your payment proof. Admin reviews and unlocks full course access.',
    },
    {
      num: '5',
      text: 'Follow course-aligned daily tasks, practise at Easy, Medium, or High difficulty, sit IELTS & PTE mock exams, and download QR-verified PDF certificates.',
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#E8A322] text-white">
      {/* Decorative Brochure Page 12 line-art speech bubbles & hairline */}
      <div className="pointer-events-none absolute top-10 right-0 hidden md:block w-[420px] opacity-80" aria-hidden="true">
        <svg viewBox="0 0 420 140" fill="none" className="w-full h-auto">
          <path d="M0 98 H420" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.85" />
          <path
            d="M110 100 C110 68 136 42 168 42 C200 42 224 64 224 94 L182 94 L152 118 L152 94 C128 94 110 96 110 100 Z"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            fill="#E8A322"
          />
          <path
            d="M168 88 C168 46 202 12 246 12 C288 12 318 42 318 76 C318 106 290 124 252 124 L218 124 L196 136 L196 118 C178 110 168 100 168 88 Z"
            stroke="#FFFFFF"
            strokeWidth="1.6"
            fill="#E8A322"
            fillOpacity="0.3"
          />
        </svg>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20 relative z-10">
        <div className="max-w-xl">
          <h2 className="font-display text-4xl sm:text-5xl font-light tracking-tight leading-[1.08] text-white">
            How to enrol<br />
            <span className="font-semibold">at SACE</span>
          </h2>
          <div className="mt-4 h-[2px] w-24 bg-white/75" aria-hidden="true" />
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 max-w-3xl">
          {steps.map((s) => (
            <div key={s.num} className="flex items-start gap-6 sm:gap-8">
              <span className="font-display text-5xl sm:text-6xl font-extralight leading-none text-white/90 w-10 shrink-0 tabular-nums select-none">
                {s.num}
              </span>
              <p className="pt-1.5 text-sm sm:text-base font-medium leading-relaxed text-white/95">
                {s.text}
              </p>
            </div>
          ))}
        </div>

        {onStart && (
          <div className="mt-10">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2 rounded-xl bg-[#520380] px-7 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#3E0261] transition-colors"
            >
              Start Your Enrolment Journey →
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

/** Subtle Adelaide architectural skyline line accent inspired by brochure page 2. */
export const SaceSkylineAccent: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 1200 72"
    fill="none"
    className={`w-full h-12 sm:h-16 ${className}`}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M0 66h60V34h24v32h18V22l16-14 16 14v44h36V40h54v26h28V30h14V18l8-8 8 8v12h14v36h48V46h40V28h28v38h36V20h34v46h40V42h24V28h22v14h24v24h50V32h18V16h12v16h18v34h46V24h42v42h38V44h32v22h40V26l22-12 22 12v40h56V38h38v28h68V30h34v36h46"
      stroke="#520380"
      strokeOpacity="0.28"
      strokeWidth="2"
    />
    <rect x="164" y="42" width="46" height="24" fill="#E8A322" fillOpacity="0.45" />
    <rect x="614" y="34" width="52" height="32" fill="#520380" fillOpacity="0.18" />
    <rect x="942" y="28" width="38" height="38" fill="#E8A322" fillOpacity="0.38" />
  </svg>
);
