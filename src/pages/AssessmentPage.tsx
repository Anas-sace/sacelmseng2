import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Award } from 'lucide-react';
import { ASSESSMENT_QUESTIONS, scoreToCefr } from '../data/assessments';
import { evaluateWriting, evaluateSpeaking } from '../lib/api';
import { AudioRecorderButton, PlaySpeechButton } from '../components/AudioRecorderButton';
import { ProgressRing } from '../components/AchievementCelebration';
import { useApp } from '../context/AppContext';
import {
  saveAssessmentResult,
  issueCertificate,
  updateUserProfile,
  logUserActivity,
} from '../lib/store';
import { makeSafeId } from '../lib/firebase';
import type { AssessmentResult } from '../types';

export const AssessmentPage: React.FC = () => {
  const {
    firebaseUser,
    profile,
    navigate,
    setPendingAssessment,
    refreshUserData,
    showToast,
    triggerAchievement,
  } = useApp();

  const [step, setStep] = useState<'intro' | 'mcq' | 'writing' | 'speaking' | 'results'>('intro');
  const [mcqIndex, setMcqIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const [writingText, setWritingText] = useState('');
  const [speakingTranscript, setSpeakingTranscript] = useState('');
  const [speakingAudio, setSpeakingAudio] = useState<{
    audioBase64: string;
    mimeType: string;
    durationSeconds: number;
  } | null>(null);

  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [issuingCert, setIssuingCert] = useState(false);

  const totalSteps = ASSESSMENT_QUESTIONS.length + 2;
  const completedSteps =
    step === 'intro'
      ? 0
      : step === 'mcq'
      ? mcqIndex
      : step === 'writing'
      ? ASSESSMENT_QUESTIONS.length
      : step === 'speaking'
      ? ASSESSMENT_QUESTIONS.length + 1
      : totalSteps;
  const progressPct = Math.round((completedSteps / totalSteps) * 100);

  const currentMcq = ASSESSMENT_QUESTIONS[mcqIndex];

  const handleCompleteAssessment = async () => {
    setEvaluating(true);
    setEvalError(null);
    try {
      const skillTotals: Record<string, { ok: number; total: number }> = {
        grammar: { ok: 0, total: 0 },
        vocabulary: { ok: 0, total: 0 },
        reading: { ok: 0, total: 0 },
        listening: { ok: 0, total: 0 },
      };
      for (const q of ASSESSMENT_QUESTIONS) {
        skillTotals[q.skill].total += 1;
        if (answers[q.id] === q.correctIndex) skillTotals[q.skill].ok += 1;
      }
      const pct = (s: { ok: number; total: number }) =>
        s.total > 0 ? Math.round((s.ok / s.total) * 100) : 0;

      const grammarPct = pct(skillTotals.grammar);
      const vocabularyPct = pct(skillTotals.vocabulary);
      const readingPct = pct(skillTotals.reading);
      const listeningPct = pct(skillTotals.listening);

      let writingPct = 0;
      let speakingPct = 0;
      let isAiEstimate = false;
      let writingFeedback: AssessmentResult['writingFeedback'];
      let speakingFeedback: AssessmentResult['speakingFeedback'];
      const notes: string[] = [];

      if (writingText.trim().length >= 10) {
        try {
          const wEval = await evaluateWriting({
            text: writingText.trim(),
            prompt:
              'Write a short paragraph describing your English learning goals and why strong communication matters for your future.',
            context: 'assessment',
          });
          writingPct = Math.min(100, Math.max(0, Math.round(wEval.scorePct)));
          writingFeedback = { summary: wEval.summary, mistakes: wEval.mistakes || [] };
          isAiEstimate = true;
        } catch (err) {
          notes.push(
            err instanceof Error
              ? `Writing AI estimate skipped: ${err.message}`
              : 'Writing AI estimate unavailable.'
          );
          writingPct = Math.min(75, Math.round((grammarPct + vocabularyPct) / 2));
        }
      }

      if (speakingAudio || speakingTranscript.trim().length >= 6) {
        try {
          const sEval = await evaluateSpeaking({
            audioBase64: speakingAudio?.audioBase64,
            mimeType: speakingAudio?.mimeType,
            durationSeconds: speakingAudio?.durationSeconds,
            transcript: speakingTranscript.trim() || undefined,
            prompt: 'Introduce yourself and describe one challenge you face when speaking English.',
            context: 'assessment',
          });
          speakingPct = Math.min(100, Math.max(0, Math.round(sEval.scorePct)));
          speakingFeedback = {
            transcript: sEval.transcript,
            summary: sEval.summary,
            measuredWordsPerMinute: sEval.measuredWordsPerMinute,
          };
          isAiEstimate = true;
        } catch (err) {
          notes.push(
            err instanceof Error
              ? `Speaking AI estimate skipped: ${err.message}`
              : 'Speaking AI estimate unavailable.'
          );
          speakingPct = Math.min(75, Math.round((listeningPct + vocabularyPct) / 2));
        }
      }

      const activeScores = [grammarPct, vocabularyPct, readingPct, listeningPct];
      if (writingText.trim().length >= 10) activeScores.push(writingPct);
      if (speakingAudio || speakingTranscript.trim().length >= 6) activeScores.push(speakingPct);
      const overallPct = Math.round(activeScores.reduce((a, b) => a + b, 0) / activeScores.length);
      const cefrLevel = scoreToCefr(overallPct);

      const entries = [
        { name: 'Grammar', score: grammarPct },
        { name: 'Vocabulary', score: vocabularyPct },
        { name: 'Reading', score: readingPct },
        { name: 'Listening', score: listeningPct },
        ...(writingText.trim().length >= 10 ? [{ name: 'Writing', score: writingPct }] : []),
        ...(speakingAudio || speakingTranscript.trim().length >= 6
          ? [{ name: 'Speaking', score: speakingPct }]
          : []),
      ].sort((a, b) => b.score - a.score);

      const strengths = entries
        .slice(0, 2)
        .map((e) => `${e.name} (${e.score}%)`)
        .join(', ');
      const improvements = entries
        .slice(-2)
        .map((e) => `${e.name} (${e.score}%)`)
        .join(', ');

      const recommendation =
        cefrLevel === 'A1' || cefrLevel === 'A2'
          ? 'Start with General English Foundations and daily Pronunciation Clinic drills.'
          : cefrLevel === 'B1' || cefrLevel === 'B2'
          ? 'Continue with General English Foundations or step into IELTS Academic / PTE Academic preparation.'
          : 'Advance directly into IELTS Academic Preparation, PTE Intensive, or Australian Workplace & Business English.';

      const finalResult: AssessmentResult = {
        assessmentId: makeSafeId('asm'),
        overallPct,
        cefrLevel,
        grammarPct,
        vocabularyPct,
        readingPct,
        listeningPct,
        writingPct,
        speakingPct,
        strengths,
        improvements,
        recommendation,
        isAiEstimate,
        writingFeedback,
        speakingFeedback,
        completedAtIso: new Date().toISOString(),
      };

      setResult(finalResult);
      if (notes.length > 0) setEvalError(notes.join(' · '));

      if (firebaseUser) {
        await saveAssessmentResult(firebaseUser.uid, finalResult);
        await updateUserProfile(firebaseUser.uid, {
          cefrLevel,
          assessmentCompleted: true,
          lastActiveAt: new Date().toISOString(),
        }).catch(() => {});
        await logUserActivity({
          userId: firebaseUser.uid,
          userName: profile?.fullName || firebaseUser.displayName || '',
          userEmail: profile?.email || firebaseUser.email || '',
          action: 'Completed Proficiency Assessment',
          category: 'assessment',
          details: `Estimated CEFR ${cefrLevel} (${overallPct}%). Strengths: ${strengths}`,
        });
        await refreshUserData();
      } else {
        setPendingAssessment(finalResult);
      }

      triggerAchievement({
        title: `Assessment Complete: CEFR ${cefrLevel}!`,
        subtitle: `Overall score ${overallPct}%. Next, explore SACE courses matched to your level.`,
        badgeLabel: 'Placement Unlocked',
        xpEarned: 100,
        tone: 'gold',
      });
      setStep('results');
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unable to finish assessment.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleIssueCertificate = async () => {
    if (!result) return;
    if (!firebaseUser) {
      showToast('Register or sign in to issue your Assessment Certificate.', 'info');
      navigate({ view: 'register' });
      return;
    }
    setIssuingCert(true);
    try {
      await issueCertificate({
        userId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'SACE Student',
        type: 'assessment',
        title: 'English Proficiency Assessment',
        detail:
          'Six-skill placement check covering Grammar, Vocabulary, Reading, Listening, Writing, and Speaking.',
        scoreSummary: `Estimated CEFR ${result.cefrLevel} · Overall ${result.overallPct}%`,
        isEstimate: true,
      });
      await refreshUserData();
      triggerAchievement({
        title: 'Assessment Certificate Issued!',
        subtitle: 'Download your QR-verified PDF certificate from My Certificates.',
        badgeLabel: 'Certificate Ready',
        xpEarned: 60,
        tone: 'purple',
      });
      navigate({ view: 'dashboard', tab: 'certificates' });
    } finally {
      setIssuingCert(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
      {firebaseUser && profile?.onboardingCompleted && (
        <div className="mb-5 rounded-xl border border-[#FFB025]/60 bg-[#FFF8E6] px-4 py-2.5 text-xs font-semibold text-[#520380]">
          Step 2 of 3 · Complete your placement assessment → Next: Explore recommended courses
        </div>
      )}

      {step !== 'intro' && (
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs text-[#5C5366] tabular-nums">
            <span>
              {step === 'mcq' && `Question ${mcqIndex + 1} of ${ASSESSMENT_QUESTIONS.length} · ${currentMcq.skill}`}
              {step === 'writing' && 'Section: Writing Task'}
              {step === 'speaking' && 'Section: Speaking Response'}
              {step === 'results' && 'Assessment Complete'}
            </span>
            <span className="font-semibold text-[#520380]">{progressPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F6F0FA]">
            <div
              className="h-full rounded-full bg-[#520380] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {step === 'intro' && (
        <div className="rounded-2xl border border-[#E4DCEB] bg-white overflow-hidden shadow-sm">
          <div className="bg-[#520380] px-8 py-6 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#E8A322]/90" />
            <p className="relative z-10 text-xs font-bold uppercase tracking-wider text-[#FFB025]">
              Rigorous 6-Skill Diagnostic · {ASSESSMENT_QUESTIONS.length} Items + Writing &amp; Speaking
            </p>
            <h1 className="relative z-10 mt-1 font-display text-3xl font-bold tracking-tight">
              English Proficiency Assessment
            </h1>
          </div>
          <div className="p-8 sm:p-10">
            <p className="text-sm sm:text-base text-[#5C5366] leading-relaxed">
              Test your proficiency rigorously from B1 to C2 across inversion, subjunctive mood,
              academic collocations, dense reading inference, multi-detail listening with distractor
              traps, structured writing, and recorded speaking.
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {[
                'Grammar (6 items)',
                'Vocabulary (5 items)',
                'Reading (5 items)',
                'Listening (4 items)',
                'Writing (Analytical)',
                'Speaking (Recorded)',
              ].map((s) => (
                <div
                  key={s}
                  className="rounded-lg border border-[#E4DCEB] bg-[#FAF8FC] px-3.5 py-2.5 font-medium text-[#1C1524]"
                >
                  {s}
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs text-[#5C5366]">
              Grammar, Vocabulary, Reading, and Listening are scored strictly and objectively.
              Writing and Speaking use AI-assisted estimates and are clearly labelled as tentative
              estimates rather than official external certifications.
            </p>

            <button
              type="button"
              onClick={() => setStep('mcq')}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#520380] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B025C]"
            >
              Begin Assessment
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {step === 'mcq' && currentMcq && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 sm:p-8 space-y-6">
          <div className="text-xs font-bold uppercase text-[#520380]">{currentMcq.skill}</div>

          {currentMcq.passage && (
            <div className="rounded-xl bg-[#FAF9FC] border border-[#E7E3EC] p-4 text-sm text-[#1C1524] leading-relaxed">
              {currentMcq.passage}
            </div>
          )}

          {currentMcq.audioText && (
            <div className="rounded-xl bg-[#FAF9FC] border border-[#E7E3EC] p-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm text-[#1C1524]">Listen to the campus audio announcement, then answer below.</span>
              <PlaySpeechButton text={currentMcq.audioText} label="Play Listening Audio" />
            </div>
          )}

          <h2 className="font-display text-xl font-semibold text-[#1C1524] leading-snug">
            {currentMcq.prompt}
          </h2>

          <div className="space-y-2.5">
            {currentMcq.options.map((opt, idx) => {
              const selected = answers[currentMcq.id] === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentMcq.id]: idx }))}
                  className={`w-full text-left rounded-lg border px-4 py-3 text-sm transition-colors ${
                    selected
                      ? 'border-[#520380] bg-[#F6F0FA] font-medium text-[#520380]'
                      : 'border-[#E7E3EC] bg-white text-[#1C1524] hover:bg-[#FAF9FC]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#E7E3EC]">
            <button
              type="button"
              disabled={mcqIndex === 0}
              onClick={() => setMcqIndex((i) => Math.max(0, i - 1))}
              className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-sm font-medium text-[#5C5366] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={answers[currentMcq.id] === undefined}
              onClick={() => {
                if (mcqIndex < ASSESSMENT_QUESTIONS.length - 1) setMcqIndex((i) => i + 1);
                else setStep('writing');
              }}
              className="rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-40"
            >
              {mcqIndex < ASSESSMENT_QUESTIONS.length - 1 ? 'Next Question' : 'Continue to Writing'}
            </button>
          </div>
        </div>
      )}

      {step === 'writing' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 sm:p-8 space-y-5">
          <div>
            <div className="text-xs font-bold uppercase text-[#520380]">Writing · AI-Assisted Estimate</div>
            <h2 className="mt-1 font-display text-xl font-bold text-[#1C1524]">
              Write a short paragraph (50–150 words)
            </h2>
            <p className="mt-2 text-sm text-[#5C5366]">
              Describe your English learning goals and explain why strong communication matters for
              your study, work, or everyday life.
            </p>
          </div>
          <textarea
            value={writingText}
            onChange={(e) => setWritingText(e.target.value)}
            rows={7}
            placeholder="Write your response here..."
            className="w-full rounded-lg border border-[#E7E3EC] p-4 text-sm text-[#1C1524] focus:border-[#520380] focus:outline-none"
          />
          <div className="flex items-center justify-between text-xs text-[#5C5366] tabular-nums">
            <span>{writingText.trim().split(/\s+/).filter(Boolean).length} words</span>
            <span>You may also skip and continue to Speaking</span>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-[#E7E3EC]">
            <button
              type="button"
              onClick={() => {
                setMcqIndex(ASSESSMENT_QUESTIONS.length - 1);
                setStep('mcq');
              }}
              className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-sm font-medium text-[#5C5366]"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setStep('speaking')}
              className="rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C]"
            >
              Continue to Speaking
            </button>
          </div>
        </div>
      )}

      {step === 'speaking' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 sm:p-8 space-y-5">
          <div>
            <div className="text-xs font-bold uppercase text-[#520380]">Speaking · AI-Assisted Estimate</div>
            <h2 className="mt-1 font-display text-xl font-bold text-[#1C1524]">
              Record a 30–60 second speaking response
            </h2>
            <p className="mt-2 text-sm text-[#5C5366]">
              Introduce yourself briefly and share one challenge you want to overcome in spoken
              English. If you prefer not to use your microphone, type what you would say below.
            </p>
          </div>

          <AudioRecorderButton
            onRecorded={(payload) => {
              setSpeakingAudio(payload);
              showToast(`Recorded ${payload.durationSeconds}s audio ready for evaluation.`, 'success');
            }}
          />

          <div>
            <label className="block text-xs font-medium text-[#5C5366] mb-1.5">
              Optional typed response (used if microphone is unavailable)
            </label>
            <textarea
              value={speakingTranscript}
              onChange={(e) => setSpeakingTranscript(e.target.value)}
              rows={4}
              placeholder="Hi, my name is..."
              className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm text-[#1C1524] focus:border-[#520380] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#E7E3EC]">
            <button
              type="button"
              onClick={() => setStep('writing')}
              className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-sm font-medium text-[#5C5366]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={evaluating}
              onClick={handleCompleteAssessment}
              className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
            >
              {evaluating && <Loader2 className="h-4 w-4 animate-spin" />}
              {evaluating ? 'Evaluating...' : 'View My Results'}
            </button>
          </div>
        </div>
      )}

      {step === 'results' && result && (
        <div className="space-y-6 animate-sace-fade-up">
          <div className="rounded-2xl bg-[#520380] p-8 text-white relative overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[#FFB025]" />
            <p className="relative z-10 text-xs font-semibold text-[#FFB025]">
              {result.isAiEstimate
                ? 'Estimated Proficiency Result · Includes AI-assisted Writing/Speaking Estimates'
                : 'Estimated Proficiency Result · Objective Score Summary'}
            </p>
            <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-6">
              <div>
                <div className="font-display text-5xl font-bold tabular-nums">CEFR {result.cefrLevel}</div>
                <p className="mt-1 text-sm text-white/85">Overall Score: {result.overallPct}%</p>
              </div>
              <ProgressRing pct={result.overallPct} size={86} accentColor="#FFB025" label={`${result.overallPct}%`} />
            </div>
          </div>

          {evalError && (
            <div className="rounded-lg border border-[#FFB025]/50 bg-[#FFF8E6] p-4 text-xs text-[#1C1524]">
              {evalError}
            </div>
          )}

          <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#1C1524]">Skill breakdown</h2>
            <div className="mt-4 space-y-3.5">
              {[
                { label: 'Grammar (Objective)', val: result.grammarPct },
                { label: 'Vocabulary (Objective)', val: result.vocabularyPct },
                { label: 'Reading (Objective)', val: result.readingPct },
                { label: 'Listening (Objective)', val: result.listeningPct },
                { label: 'Writing (AI Estimate)', val: result.writingPct },
                { label: 'Speaking (AI Estimate)', val: result.speakingPct },
              ].map((s) => (
                <div key={s.label}>
                  <div className="flex justify-between text-xs text-[#5C5366] tabular-nums">
                    <span className="font-medium text-[#1C1524]">{s.label}</span>
                    <span>{s.val}%</span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#F6F0FA]">
                    <div
                      className="h-full rounded-full bg-[#520380] transition-all duration-700"
                      style={{ width: `${s.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E7E3EC] bg-white p-5">
              <h3 className="font-display text-sm font-bold text-[#1C1524]">Strengths</h3>
              <p className="mt-1.5 text-sm text-[#5C5366]">{result.strengths}</p>
            </div>
            <div className="rounded-xl border border-[#E7E3EC] bg-white p-5">
              <h3 className="font-display text-sm font-bold text-[#1C1524]">Focus Areas</h3>
              <p className="mt-1.5 text-sm text-[#5C5366]">{result.improvements}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-6">
            <h3 className="font-display text-base font-bold text-[#1C1524]">Recommended Learning Direction</h3>
            <p className="mt-1.5 text-sm text-[#5C5366] leading-relaxed">{result.recommendation}</p>
            {result.writingFeedback?.summary && (
              <p className="mt-3 pt-3 border-t border-[#E7E3EC] text-xs text-[#5C5366]">
                <strong className="text-[#1C1524]">Writing note (AI estimate):</strong> {result.writingFeedback.summary}
              </p>
            )}
            {result.speakingFeedback?.summary && (
              <p className="mt-2 text-xs text-[#5C5366]">
                <strong className="text-[#1C1524]">Speaking note (AI estimate):</strong> {result.speakingFeedback.summary}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Primary next step after assessment: Explore Courses */}
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#520380] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B025C]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#FFB025]" />
              Explore Recommended Courses
              <ArrowRight className="h-4 w-4" />
            </button>

            {!firebaseUser ? (
              <button
                type="button"
                onClick={() => navigate({ view: 'register' })}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#FFB025] bg-[#FFF8E6] px-5 py-2.5 text-sm font-semibold text-[#1C1524]"
              >
                Register &amp; Save Results
              </button>
            ) : (
              <button
                type="button"
                disabled={issuingCert}
                onClick={handleIssueCertificate}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E7E3EC] bg-white px-5 py-3 text-sm font-semibold text-[#520380] hover:bg-[#F6F0FA] disabled:opacity-60"
              >
                <Award className="h-4 w-4" />
                {issuingCert ? 'Issuing...' : 'Issue Assessment Certificate'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
