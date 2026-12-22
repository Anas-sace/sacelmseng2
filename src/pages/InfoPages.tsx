import React, { useState, useEffect } from 'react';
import { CheckCircle2, Search, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactMessage, fetchCertificateById } from '../lib/store';
import { HERO_IMAGE, IMG_IELTS, IMG_PTE } from '../data/catalog';
import { SaceCricosEmblem } from '../components/BrandMark';
import type { CertificateRecord } from '../types';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-6 space-y-4">
          <p className="text-sm font-medium text-[#520380]">About SACE</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1524]">
            South Australian College of English
          </h1>
          <p className="text-sm sm:text-base text-[#5C5366] leading-relaxed">
            Founded in Adelaide in 1987, SACE has welcomed students from across the globe to study
            General English, Academic Pathways, IELTS &amp; PTE preparation, and Cambridge CELTA
            teacher training at Waymouth Street.
          </p>
          <p className="text-sm sm:text-base text-[#5C5366] leading-relaxed">
            This digital Learning Management System extends that clear, student-first philosophy
            online — connecting placement checks, structured lessons, daily practice, mock tests,
            and verifiable certificates in one calm workspace.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C]"
            >
              Explore Programmes
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'contact' })}
              className="rounded-lg border border-[#E7E3EC] px-5 py-2.5 text-sm font-semibold text-[#1C1524]"
            >
              Contact Adelaide Campus
            </button>
          </div>
        </div>
        <div className="md:col-span-6 space-y-4">
          <img
            src={HERO_IMAGE}
            alt="SACE Adelaide campus seminar room"
            referrerPolicy="no-referrer"
            className="w-full rounded-xl border border-[#E4DCEB] object-cover aspect-[4/3]"
          />
          <div className="flex items-center justify-center rounded-xl border border-[#E4DCEB] bg-[#FAF8FC] p-4 gap-4">
            <SaceCricosEmblem className="h-16 w-auto object-contain" />
            <div className="text-xs text-[#5C5366] leading-relaxed">
              <strong className="text-[#520380] block">Official CRICOS Provider Crest</strong>
              Est. 1987 · Woodards House, 47 Waymouth St, Adelaide SA 5000
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-[#E7E3EC]">
        <div>
          <h2 className="font-display text-base font-semibold text-[#1C1524]">Adelaide Campus</h2>
          <p className="mt-1.5 text-sm text-[#5C5366]">
            Level 1, 47 Waymouth Street, Adelaide SA 5000 — steps from the free city tram zone.
          </p>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-[#1C1524]">Official Website</h2>
          <p className="mt-1.5 text-sm text-[#5C5366]">
            Learn more about on-campus intakes and pathways at{' '}
            <a href="https://sace.edu.au/" target="_blank" rel="noreferrer" className="text-[#520380] underline">
              sace.edu.au
            </a>
            .
          </p>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-[#1C1524]">Quality Governance</h2>
          <p className="mt-1.5 text-sm text-[#5C5366]">
            Trainer verification and course approval are maintained separately by SACE administrators.
          </p>
        </div>
      </div>
    </div>
  );
};

export const TrainersPage: React.FC = () => {
  const { trainers, courses, navigate } = useApp();
  const approved = trainers.filter((t) => t.verificationStatus === 'approved');

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#1C1524]">
          Faculty &amp; approved trainers
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#5C5366] leading-relaxed">
          Learn from SACE institutional educators and independently verified specialist trainers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {approved.map((t) => {
          const initials =
            t.avatarInitials ||
            t.displayName
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();
          const taughtCount = courses.filter((c) =>
            c.trainerName.toLowerCase().includes(t.displayName.split(' ')[0].toLowerCase())
          ).length;

          return (
            <div key={t.trainerId} className="rounded-xl border border-[#E7E3EC] bg-white p-6 flex flex-col gap-4">
              <div className="flex items-start gap-4">
                <div className="h-12 w-12 rounded-lg bg-[#520380] text-white font-display font-bold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#520380] font-medium">
                    <span>{t.isInstitutional ? 'SACE Faculty' : 'Verified Independent Trainer'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{t.experienceYears || 5}+ yrs</span>
                  </div>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-[#1C1524]">{t.displayName}</h2>
                  <p className="text-xs text-[#5C5366]">{t.title}</p>
                </div>
              </div>
              <p className="text-sm text-[#5C5366] leading-relaxed">{t.bio}</p>
              <div className="mt-auto pt-4 border-t border-[#E7E3EC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5366]">
                <span>{t.qualifications || t.specialties}</span>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'courses' })}
                  className="font-semibold text-[#520380] hover:underline whitespace-nowrap shrink-0"
                >
                  View Courses ({taughtCount})
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ExamInfoPage: React.FC<{ exam: 'IELTS' | 'PTE' }> = ({ exam }) => {
  const { navigate, firebaseUser } = useApp();
  const isIelts = exam === 'IELTS';
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-sm font-medium text-[#520380]">SACE Mock Examination Centre</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1524]">
            {isIelts ? 'IELTS Academic Preparation' : 'PTE Academic Preparation'}
          </h1>
          <p className="text-sm sm:text-base text-[#5C5366] leading-relaxed">
            {isIelts
              ? 'Practise Listening, Reading, Writing Task 2, and Speaking Part 2/3 under realistic timers with structured criteria feedback.'
              : 'Prepare for integrated Speaking & Writing, Reading Fill in the Blanks, and Listening comprehension matching current computer-based formats.'}
          </p>
          <p className="text-xs text-[#B57400] font-medium">
            All internal SACE scores are mock estimates for study planning — not official {exam} results.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                navigate(firebaseUser ? { view: 'dashboard', tab: 'exams' } : { view: 'login' })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B025C]"
            >
              Start {exam} Mock Exam
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: isIelts ? 'pte-info' : 'ielts-info' })}
              className="rounded-lg border border-[#E7E3EC] px-5 py-3 text-sm font-semibold text-[#1C1524]"
            >
              Explore {isIelts ? 'PTE' : 'IELTS'} Prep
            </button>
          </div>
        </div>
        <div className="lg:col-span-6">
          <img
            src={isIelts ? IMG_IELTS : IMG_PTE}
            alt={`${exam} preparation study setup`}
            referrerPolicy="no-referrer"
            className="w-full rounded-xl border border-[#E7E3EC] object-cover aspect-[4/3]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-8 border-t border-[#E7E3EC]">
        {(isIelts
          ? [
              { title: 'Listening', desc: 'Audio comprehension with campus & community announcements.' },
              { title: 'Reading', desc: 'Academic passage with True / False / Not Given practice.' },
              { title: 'Writing', desc: 'Timed essay task with criteria-based AI estimated band.' },
              { title: 'Speaking', desc: 'Recorded spoken response evaluated on clarity and cohesion.' },
            ]
          : [
              { title: 'Read Aloud', desc: 'Recorded sentence read-aloud with word-level transcript match.' },
              { title: 'Summarise Text', desc: 'Single-sentence condensation checking length and grammar.' },
              { title: 'Reading Blanks', desc: 'Contextual academic collocation and grammar blanks.' },
              { title: 'Listening', desc: 'Short academic talk with detail comprehension checks.' },
            ]
        ).map((item) => (
          <div key={item.title} className="rounded-xl border border-[#E7E3EC] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#1C1524]">{item.title}</h2>
            <p className="mt-1.5 text-sm text-[#5C5366]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Course Enrolment');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      setErr('Please fill out your name, a valid email address, and your message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
      });
      setSent(true);
      showToast('Inquiry sent to SACE Student Services.', 'success');
    } catch {
      setErr('Unable to submit your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#1C1524]">Contact SACE</h1>
      <p className="mt-2 text-sm text-[#5C5366]">
        Questions about courses, independent trainer onboarding, or mock tests? Send a message to
        our Adelaide team.
      </p>

      {sent ? (
        <div className="mt-8 rounded-xl border border-[#E7E3EC] bg-[#F6F0FA] p-8 text-center">
          <CheckCircle2 className="h-8 w-8 text-[#520380] mx-auto" />
          <h2 className="mt-3 font-display text-xl font-bold text-[#1C1524]">Message received</h2>
          <p className="mt-1 text-sm text-[#5C5366]">
            Thank you for reaching out. Our team will respond via email.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 rounded-xl border border-[#E7E3EC] bg-white p-6 sm:p-8 space-y-5">
          {err && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">{err}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2.5 text-sm focus:border-[#520380] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5366] mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2.5 text-sm focus:border-[#520380] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Topic</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] bg-white px-3.5 py-2.5 text-sm focus:border-[#520380] focus:outline-none"
            >
              <option>Course Enrolment</option>
              <option>English Assessment</option>
              <option>IELTS &amp; PTE Mock Centre</option>
              <option>Become an Approved Trainer</option>
              <option>Certificate Verification</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1">Message</label>
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-[#E7E3EC] p-3.5 text-sm focus:border-[#520380] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#520380] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );
};

export const VerifyCertificatePage: React.FC<{ initialCertId?: string }> = ({ initialCertId }) => {
  const [certId, setCertId] = useState(initialCertId || '');
  const [loading, setLoading] = useState(false);
  const [cert, setCert] = useState<CertificateRecord | null>(null);
  const [searched, setSearched] = useState(false);

  const runLookup = async (id: string) => {
    const clean = id.trim();
    if (!clean) return;
    setLoading(true);
    setSearched(true);
    try {
      const found = await fetchCertificateById(clean);
      setCert(found);
    } catch {
      setCert(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId) runLookup(initialCertId);
  }, [initialCertId]);

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
      <div className="text-center">
        <SaceCricosEmblem className="h-24 w-auto object-contain mx-auto mb-3" />
        <h1 className="mt-2 font-display text-3xl font-bold text-[#1C1524]">
          Verify a SACE Certificate
        </h1>
        <p className="mt-2 text-sm text-[#5C5366]">
          Enter the unique Certificate ID printed on the certificate or scan its QR code.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLookup(certId);
        }}
        className="mt-8 flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C5366]" />
          <input
            type="text"
            value={certId}
            onChange={(e) => setCertId(e.target.value)}
            placeholder="e.g. SACE-2026-CRS-AB12CD"
            className="w-full rounded-lg border border-[#E7E3EC] pl-9 pr-3 py-2.5 text-sm font-mono focus:border-[#520380] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] whitespace-nowrap shrink-0"
        >
          {loading ? 'Checking...' : 'Verify'}
        </button>
      </form>

      {searched && !loading && (
        <div className="mt-8">
          {cert ? (
            <div className="rounded-xl border border-[#520380]/30 bg-[#F6F0FA] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#520380]">
                <CheckCircle2 className="h-5 w-5" />
                Valid Certificate Record Found
              </div>
              <div className="pt-2 border-t border-[#E7E3EC] space-y-1.5 text-sm">
                <div><span className="text-[#5C5366]">Student:</span> <strong className="text-[#1C1524]">{cert.studentName}</strong></div>
                <div><span className="text-[#5C5366]">Title:</span> <strong className="text-[#1C1524]">{cert.title}</strong></div>
                <div><span className="text-[#5C5366]">Result:</span> <span className="text-[#1C1524]">{cert.scoreSummary}</span></div>
                <div><span className="text-[#5C5366]">Issued:</span> <span className="text-[#1C1524]">{cert.issueDate}</span></div>
                <div><span className="text-[#5C5366]">Certificate ID:</span> <span className="font-mono text-[#1C1524]">{cert.certificateId}</span></div>
                <div><span className="text-[#5C5366]">Signatory:</span> <span className="text-[#1C1524]">{cert.signatory}</span></div>
              </div>
              {cert.isEstimate && (
                <p className="text-xs text-[#B57400] pt-2">
                  Note: Reflects an internally generated estimated assessment or mock exam result, not an official external certification.
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[#E7E3EC] bg-white p-6 text-center text-sm text-[#5C5366]">
              No matching certificate record was found for <span className="font-mono text-[#1C1524]">{certId}</span>.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
