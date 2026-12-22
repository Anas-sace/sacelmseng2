import React, { useState, useEffect } from 'react';
import { Clock, Award, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { IELTS_MOCK_LEVELS, PTE_MOCK_LEVELS } from '../data/assessments';
import { evaluateWriting, evaluateSpeaking } from '../lib/api';
import { saveMockAttempt, issueCertificate, logUserActivity } from '../lib/store';
import { AudioRecorderButton, PlaySpeechButton } from '../components/AudioRecorderButton';
import { ProgressRing } from '../components/AchievementCelebration';
import { SaceBrochureCurveHeader } from '../components/BrochureMotifs';
import { useApp } from '../context/AppContext';
import type { ExamDifficulty, MockExamAttempt } from '../types';

const DIFFICULTIES: { id: ExamDifficulty; label: string; desc: string; badgeClass: string }[] = [
  { id: 'Easy', label: 'Easy (Foundation)', desc: 'Accessible passages & structured prompts', badgeClass: 'bg-emerald-600 text-white' },
  { id: 'Medium', label: 'Medium (Standard)', desc: 'Official-style academic exam benchmark', badgeClass: 'bg-[#FFB025] text-[#1C1524]' },
  { id: 'High', label: 'High (Intensive)', desc: 'Rigorous C1–C2 analytical exam tier', badgeClass: 'bg-[#520380] text-white' },
];

export const MockExamTab: React.FC = () => {
  const {
    firebaseUser,
    profile,
    mockAttempts,
    refreshUserData,
    navigate,
    showToast,
    triggerAchievement,
  } = useApp();

  const [exam, setExam] = useState<'IELTS' | 'PTE'>('IELTS');
  const [difficulty, setDifficulty] = useState<ExamDifficulty>('Medium');
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [section, setSection] = useState<number>(0);

  const ieltsData = IELTS_MOCK_LEVELS[difficulty];
  const pteData = PTE_MOCK_LEVELS[difficulty];

  // Answers
  const [ieltsListen, setIeltsListen] = useState<Record<string, number>>({});
  const [ieltsRead, setIeltsRead] = useState<Record<string, number>>({});
  const [ieltsWrite, setIeltsWrite] = useState('');
  const [ieltsSpeakText, setIeltsSpeakText] = useState('');
  const [ieltsSpeakAudio, setIeltsSpeakAudio] = useState<{ audioBase64: string; mimeType: string; durationSeconds: number } | null>(null);

  const [pteReadAloudText, setPteReadAloudText] = useState('');
  const [pteReadAloudAudio, setPteReadAloudAudio] = useState<{ audioBase64: string; mimeType: string; durationSeconds: number } | null>(null);
  const [pteSummary, setPteSummary] = useState('');
  const [pteBlanks, setPteBlanks] = useState<Record<string, number>>({});
  const [pteListenAns, setPteListenAns] = useState<Record<string, number>>({});

  const [submitting, setSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState<MockExamAttempt | null>(null);
  const [reviewDetails, setReviewDetails] = useState<string[]>([]);

  useEffect(() => {
    if (!started) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started]);

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const startMock = (type: 'IELTS' | 'PTE', diff: ExamDifficulty) => {
    setExam(type);
    setDifficulty(diff);
    setIeltsListen({});
    setIeltsRead({});
    setIeltsWrite('');
    setIeltsSpeakText('');
    setIeltsSpeakAudio(null);
    setPteReadAloudText('');
    setPteReadAloudAudio(null);
    setPteSummary('');
    setPteBlanks({});
    setPteListenAns({});
    setReviewDetails([]);

    const mins =
      type === 'IELTS'
        ? IELTS_MOCK_LEVELS[diff].durationMinutes
        : PTE_MOCK_LEVELS[diff].durationMinutes;
    setSecondsLeft(mins * 60);
    setSection(0);
    setLatestResult(null);
    setStarted(true);
  };

  const submitExam = async () => {
    if (!firebaseUser) return;
    setSubmitting(true);
    try {
      const notes: string[] = [];
      if (exam === 'IELTS') {
        const lCorrect = ieltsData.listening.questions.filter((q) => ieltsListen[q.id] === q.correct).length;
        const rCorrect = ieltsData.reading.questions.filter((q) => ieltsRead[q.id] === q.correct).length;
        const listeningBand = Number(
          (ieltsData.baseBand + (lCorrect / ieltsData.listening.questions.length) * ieltsData.bandSpan).toFixed(1)
        );
        const readingBand = Number(
          (ieltsData.baseBand + (rCorrect / ieltsData.reading.questions.length) * ieltsData.bandSpan).toFixed(1)
        );

        ieltsData.listening.questions.forEach((q, idx) => {
          notes.push(`L${idx + 1}: ${ieltsListen[q.id] === q.correct ? 'Correct' : 'Review'} — ${q.explanation}`);
        });
        ieltsData.reading.questions.forEach((q, idx) => {
          notes.push(`R${idx + 1}: ${ieltsRead[q.id] === q.correct ? 'Correct' : 'Review'} — ${q.explanation}`);
        });

        let writingBand = Number((ieltsData.baseBand + 0.5).toFixed(1));
        let speakingBand = Number((ieltsData.baseBand + 0.5).toFixed(1));
        let summary = `Scored ${lCorrect}/${ieltsData.listening.questions.length} in Listening and ${rCorrect}/${ieltsData.reading.questions.length} in Reading (${difficulty} tier).`;

        if (ieltsWrite.trim().length >= 20) {
          try {
            const w = await evaluateWriting({ text: ieltsWrite.trim(), prompt: ieltsData.writingPrompt, context: 'ielts' });
            writingBand =
              w.examScoreEstimate && w.examScoreEstimate <= 9
                ? w.examScoreEstimate
                : Number((ieltsData.baseBand + (w.scorePct / 100) * ieltsData.bandSpan).toFixed(1));
            summary = `${summary} Writing note: ${w.summary}`;
          } catch {
            // keep conservative fallback
          }
        }
        if (ieltsSpeakAudio || ieltsSpeakText.trim().length >= 10) {
          try {
            const sp = await evaluateSpeaking({
              audioBase64: ieltsSpeakAudio?.audioBase64,
              mimeType: ieltsSpeakAudio?.mimeType,
              transcript: ieltsSpeakText.trim() || undefined,
              durationSeconds: ieltsSpeakAudio?.durationSeconds,
              prompt: ieltsData.speakingPrompt,
              context: 'ielts',
            });
            speakingBand =
              sp.examScoreEstimate && sp.examScoreEstimate <= 9
                ? sp.examScoreEstimate
                : Number((ieltsData.baseBand + (sp.scorePct / 100) * ieltsData.bandSpan).toFixed(1));
          } catch {
            // ignore
          }
        }

        const overallBand = Number((((listeningBand + readingBand + writingBand + speakingBand) / 4) * 2).toFixed(0)) / 2;
        const saved = await saveMockAttempt(firebaseUser.uid, {
          examType: 'IELTS',
          difficulty,
          testTitle: ieltsData.title,
          overallScore: overallBand,
          listeningScore: listeningBand,
          readingScore: readingBand,
          writingScore: writingBand,
          speakingScore: speakingBand,
          feedbackSummary: summary,
          strengths: listeningBand >= readingBand ? 'Listening detail recognition' : 'Reading passage accuracy',
          improvements: ieltsData.rubricHint,
        });
        setLatestResult(saved);
        setReviewDetails(notes);
        await logUserActivity({
          userId: firebaseUser.uid,
          userName: profile?.fullName || firebaseUser.displayName || '',
          userEmail: profile?.email || firebaseUser.email || '',
          action: `Completed IELTS Mock (${difficulty})`,
          category: 'exam',
          details: `Estimated Overall Band ${overallBand} (L:${listeningBand} R:${readingBand} W:${writingBand} S:${speakingBand})`,
        });
        triggerAchievement({
          title: `IELTS ${difficulty} Mock Completed!`,
          subtitle: `Estimated Overall Band ${overallBand} — review your detailed explanations below or issue a mock certificate.`,
          badgeLabel: `IELTS · ${difficulty}`,
          xpEarned: difficulty === 'High' ? 100 : difficulty === 'Medium' ? 75 : 50,
          tone: 'gold',
        });
      } else {
        const blankResults = pteData.readingBlanks.blanks.map((b) => {
          const ok = pteBlanks[b.id] === b.correct;
          notes.push(`Reading ${b.label}: ${ok ? 'Correct' : `Expected "${b.options[b.correct]}"`}`);
          return ok;
        });
        const listenResults = pteData.listening.questions.map((q, idx) => {
          const ok = pteListenAns[q.id] === q.correct;
          notes.push(`Listening Q${idx + 1}: ${ok ? 'Correct' : 'Review'} — ${q.explanation}`);
          return ok;
        });

        const blanksOk = blankResults.filter(Boolean).length;
        const listenOk = listenResults.filter(Boolean).length;
        const rScore = Math.min(90, Math.round(pteData.baseScore + (blanksOk / blankResults.length) * (90 - pteData.baseScore - 4)));
        const lScore = Math.min(90, Math.round(pteData.baseScore + (listenOk / listenResults.length) * (90 - pteData.baseScore - 4)));

        let sScore = pteData.baseScore + 6;
        let wScore = pteData.baseScore + 6;
        let summary = `Scored ${blanksOk}/${blankResults.length} Reading Blanks and ${listenOk}/${listenResults.length} Listening items correctly on ${difficulty} tier.`;

        if (pteSummary.trim().length >= 15) {
          try {
            const w = await evaluateWriting({ text: pteSummary.trim(), prompt: pteData.writingSummaryPassage, context: 'pte' });
            wScore = Math.min(
              90,
              Math.max(10, Math.round(w.examScoreEstimate && w.examScoreEstimate <= 90 ? w.examScoreEstimate : 10 + (w.scorePct / 100) * 80))
            );
            summary = `${summary} Summary feedback: ${w.summary}`;
          } catch {
            // ignore
          }
        }
        if (pteReadAloudAudio || pteReadAloudText.trim().length >= 10) {
          try {
            const sp = await evaluateSpeaking({
              audioBase64: pteReadAloudAudio?.audioBase64,
              mimeType: pteReadAloudAudio?.mimeType,
              transcript: pteReadAloudText.trim() || undefined,
              targetText: pteData.speakingReadAloud,
              context: 'pte',
            });
            sScore = Math.min(90, Math.max(10, Math.round(sp.scorePct * 0.9)));
          } catch {
            // ignore
          }
        }

        const overall = Math.round((rScore + lScore + wScore + sScore) / 4);
        const saved = await saveMockAttempt(firebaseUser.uid, {
          examType: 'PTE',
          difficulty,
          testTitle: pteData.title,
          overallScore: overall,
          listeningScore: lScore,
          readingScore: rScore,
          writingScore: wScore,
          speakingScore: sScore,
          feedbackSummary: summary,
          strengths: rScore >= lScore ? 'Contextual reading collocations' : 'Short lecture listening recall',
          improvements: 'Ensure single-sentence summaries stay between 5 and 75 words with clean punctuation.',
        });
        setLatestResult(saved);
        setReviewDetails(notes);
        await logUserActivity({
          userId: firebaseUser.uid,
          userName: profile?.fullName || firebaseUser.displayName || '',
          userEmail: profile?.email || firebaseUser.email || '',
          action: `Completed PTE Mock (${difficulty})`,
          category: 'exam',
          details: `Estimated Overall ${overall}/90 (L:${lScore} R:${rScore} W:${wScore} S:${sScore})`,
        });
        triggerAchievement({
          title: `PTE ${difficulty} Mock Completed!`,
          subtitle: `Estimated Overall Score ${overall}/90 — check your item breakdown below.`,
          badgeLabel: `PTE · ${difficulty}`,
          xpEarned: difficulty === 'High' ? 100 : difficulty === 'Medium' ? 75 : 50,
          tone: 'gold',
        });
      }

      setStarted(false);
      await refreshUserData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssueMockCert = async (attempt: MockExamAttempt) => {
    if (!firebaseUser) return;
    await issueCertificate({
      userId: firebaseUser.uid,
      studentName: profile?.fullName || firebaseUser.displayName || 'SACE Student',
      type: 'mock_exam',
      title: attempt.testTitle,
      detail: `${attempt.difficulty || 'Medium'} tier mock ${attempt.examType} practice assessment covering Listening, Reading, Writing, and Speaking.`,
      scoreSummary:
        attempt.examType === 'IELTS'
          ? `Est. Mock Band ${attempt.overallScore} (${attempt.difficulty || 'Medium'} · Not official)`
          : `Est. Mock Score ${attempt.overallScore}/90 (${attempt.difficulty || 'Medium'} · Not official)`,
      isEstimate: true,
    });
    await refreshUserData();
    triggerAchievement({
      title: 'Mock Certificate Issued!',
      subtitle: 'Your QR-verified PDF certificate is now ready in My Certificates.',
      badgeLabel: 'Certificate Earned',
      xpEarned: 60,
      tone: 'purple',
    });
    navigate({ view: 'dashboard', tab: 'certificates' });
  };

  if (started) {
    const sections =
      exam === 'IELTS'
        ? ['1. Listening', '2. Reading', '3. Writing', '4. Speaking']
        : ['1. Speaking & Writing', '2. Reading', '3. Listening'];

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-[#FFB025] text-[#1C1524]">
                {difficulty} Level
              </span>
              <h1 className="font-display text-lg font-bold text-[#1C1524]">
                {exam === 'IELTS' ? ieltsData.title : pteData.title}
              </h1>
            </div>
            <p className="text-xs text-[#B57400] mt-0.5">
              Timed practice mock examination — results are study estimates, not official certifications.
            </p>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-sm font-bold tabular-nums ${secondsLeft < 180 ? 'bg-red-50 text-red-700' : 'bg-[#F6F0FA] text-[#520380]'}`}>
            <Clock className="h-4 w-4" />
            {fmtTime(secondsLeft)}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {sections.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setSection(idx)}
              className={`rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                section === idx ? 'border-[#520380] bg-[#520380] text-white' : 'border-[#E7E3EC] bg-white text-[#5C5366]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          {exam === 'IELTS' && section === 0 && (
            <>
              <PlaySpeechButton text={ieltsData.listening.audioText} label="Play Listening Audio" />
              {ieltsData.listening.questions.map((q, qi) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-semibold text-[#1C1524]">{qi + 1}. {q.prompt}</p>
                  {q.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIeltsListen((p) => ({ ...p, [q.id]: idx }))}
                      className={`block w-full text-left rounded-lg border px-4 py-2.5 text-sm ${
                        ieltsListen[q.id] === idx ? 'border-[#520380] bg-[#F6F0FA] font-medium text-[#520380]' : 'border-[#E7E3EC]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ))}
            </>
          )}

          {exam === 'IELTS' && section === 1 && (
            <>
              <p className="text-sm bg-[#FAF9FC] border border-[#E7E3EC] rounded-xl p-5 leading-relaxed text-[#1C1524]">
                {ieltsData.reading.passage}
              </p>
              {ieltsData.reading.questions.map((q, qi) => (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-semibold text-[#1C1524]">{qi + 1}. {q.prompt}</p>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setIeltsRead((p) => ({ ...p, [q.id]: idx }))}
                        className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                          ieltsRead[q.id] === idx ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]' : 'border-[#E7E3EC]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {exam === 'IELTS' && section === 2 && (
            <>
              <p className="text-sm font-medium text-[#1C1524] bg-[#FAF9FC] border border-[#E7E3EC] rounded-lg p-4">
                {ieltsData.writingPrompt}
              </p>
              <p className="text-xs text-[#520380]">Rubric guidance: {ieltsData.rubricHint}</p>
              <textarea
                rows={9}
                value={ieltsWrite}
                onChange={(e) => setIeltsWrite(e.target.value)}
                placeholder="Write your essay response..."
                className="w-full rounded-lg border border-[#E7E3EC] p-4 text-sm focus:border-[#520380] focus:outline-none"
              />
              <span className="text-xs text-[#5C5366] tabular-nums">
                {ieltsWrite.trim().split(/\s+/).filter(Boolean).length} / {ieltsData.writingMinWords}+ words target
              </span>
            </>
          )}

          {exam === 'IELTS' && section === 3 && (
            <>
              <p className="text-sm font-medium text-[#1C1524] bg-[#FAF9FC] border border-[#E7E3EC] rounded-lg p-4">
                {ieltsData.speakingPrompt}
              </p>
              <AudioRecorderButton onRecorded={setIeltsSpeakAudio} />
              <textarea
                rows={4}
                value={ieltsSpeakText}
                onChange={(e) => setIeltsSpeakText(e.target.value)}
                placeholder="Or type your spoken response if microphone is unavailable..."
                className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm"
              />
            </>
          )}

          {exam === 'PTE' && section === 0 && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-sm font-bold text-[#520380]">Part A: Read Aloud</h2>
                <p className="text-sm bg-[#FAF9FC] border border-[#E7E3EC] rounded-lg p-4 leading-relaxed">{pteData.speakingReadAloud}</p>
                <AudioRecorderButton onRecorded={setPteReadAloudAudio} />
                <input
                  value={pteReadAloudText}
                  onChange={(e) => setPteReadAloudText(e.target.value)}
                  placeholder="Optional typed transcript"
                  className="w-full rounded-lg border border-[#E7E3EC] px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-3 pt-4 border-t border-[#E7E3EC]">
                <h2 className="font-display text-sm font-bold text-[#520380]">Part B: Summarise Written Text (1 sentence, 5–75 words)</h2>
                <p className="text-sm bg-[#FAF9FC] border border-[#E7E3EC] rounded-lg p-4 leading-relaxed">{pteData.writingSummaryPassage}</p>
                <textarea
                  rows={3}
                  value={pteSummary}
                  onChange={(e) => setPteSummary(e.target.value)}
                  placeholder="Write a single grammatical sentence capturing the main idea..."
                  className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm"
                />
                <span className="text-xs text-[#5C5366] tabular-nums">
                  {pteSummary.trim().split(/\s+/).filter(Boolean).length} words (recommended 5–75 words)
                </span>
              </div>
            </div>
          )}

          {exam === 'PTE' && section === 1 && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed bg-[#FAF8FC] border border-[#E4DCEB] rounded-lg p-5">
                {pteData.readingBlanks.text}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pteData.readingBlanks.blanks.map((b) => (
                  <div key={b.id}>
                    <label className="block text-xs font-semibold text-[#520380] mb-1.5">{b.label}</label>
                    <select
                      value={pteBlanks[b.id] ?? ''}
                      onChange={(e) =>
                        setPteBlanks((prev) => ({
                          ...prev,
                          [b.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[#E4DCEB] bg-white px-3 py-2 text-sm focus:border-[#520380] focus:outline-none"
                    >
                      <option value="">Select best fit...</option>
                      {b.options.map((o, i) => (
                        <option key={o} value={i}>{o}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {exam === 'PTE' && section === 2 && (
            <div className="space-y-5">
              <PlaySpeechButton text={pteData.listening.audioText} label="Play Academic Lecture Audio" />
              {pteData.listening.questions.map((q, qi) => (
                <div key={q.id} className="space-y-2 pt-2 border-t border-[#E4DCEB] first:border-0 first:pt-0">
                  <p className="text-sm font-semibold text-[#1C1524]">{qi + 1}. {q.prompt}</p>
                  {q.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPteListenAns((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`block w-full text-left rounded-lg border px-4 py-2.5 text-sm transition-colors ${
                        pteListenAns[q.id] === idx
                          ? 'border-[#520380] bg-[#F6F0FA] font-medium text-[#520380]'
                          : 'border-[#E4DCEB] hover:bg-[#FAF8FC]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}

          <div className="pt-5 border-t border-[#E7E3EC] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStarted(false)}
              className="rounded-lg border border-[#E7E3EC] px-4 py-2 text-xs font-semibold text-[#5C5366]"
            >
              Exit Exam
            </button>
            <div className="flex gap-2">
              {section < sections.length - 1 && (
                <button
                  type="button"
                  onClick={() => setSection((s) => s + 1)}
                  className="rounded-lg border border-[#520380] px-4 py-2 text-xs font-semibold text-[#520380]"
                >
                  Next Section →
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={submitExam}
                className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B025C] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Examination
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SaceBrochureCurveHeader
        eyebrow="SACE Examination Preparation · Timed Practice"
        title="IELTS & PTE Mock Exam Centre"
        subtitle="Choose Easy, Medium, or High difficulty and sit realistic multi-section timed mocks. All scores are tentative study estimates, never official exam certifications."
      />

      {/* 3-Level Difficulty Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDifficulty(d.id)}
            className={`text-left rounded-xl border-2 p-4 transition-all ${
              difficulty === d.id
                ? 'border-[#520380] bg-[#F6F0FA] shadow-xs'
                : 'border-[#E7E3EC] bg-white hover:border-[#520380]/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${d.badgeClass}`}>
                {d.id}
              </span>
              {difficulty === d.id && <CheckCircle2 className="h-4 w-4 text-[#520380]" />}
            </div>
            <div className="mt-2 font-display text-sm font-bold text-[#1C1524]">{d.label}</div>
            <div className="mt-0.5 text-xs text-[#5C5366]">{d.desc}</div>
          </button>
        ))}
      </div>

      {/* Exam Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E4DCEB] bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all">
          <div>
            <div className="h-[4px] bg-[#E8A322]" />
            <div className="h-[6px] bg-[#520380]" />
            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#520380]">
                  4 Timed Sections · {ieltsData.durationMinutes} min
                </span>
                <span className="rounded-md bg-[#FFF8E6] px-2 py-0.5 text-xs font-bold text-[#B57400]">
                  {ieltsData.targetBand}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1C1524]">{ieltsData.title}</h2>
              <p className="mt-2 text-sm text-[#5C5366]">
                {ieltsData.listening.questions.length} Listening MCQs, {ieltsData.reading.questions.length} Academic Reading checks, Task 2 Essay ({ieltsData.writingMinWords}+ words), and Speaking Part 2/3 response.
              </p>
            </div>
          </div>
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => startMock('IELTS', difficulty)}
              className="w-fit rounded-xl bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3E0261]"
            >
              Start IELTS ({difficulty})
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DCEB] bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all">
          <div>
            <div className="h-[4px] bg-[#E8A322]" />
            <div className="h-[6px] bg-[#520380]" />
            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#520380]">
                  3 Timed Sections · {pteData.durationMinutes} min
                </span>
                <span className="rounded-md bg-[#FFF8E6] px-2 py-0.5 text-xs font-bold text-[#B57400]">
                  {pteData.targetScore}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-[#1C1524]">{pteData.title}</h2>
              <p className="mt-2 text-sm text-[#5C5366]">
                Read Aloud word-match scoring, Summarise Written Text (1 sentence), {pteData.readingBlanks.blanks.length} Reading Fill-in-the-Blanks, and {pteData.listening.questions.length} Listening MCQs.
              </p>
            </div>
          </div>
          <div className="px-6 pb-6">
            <button
              type="button"
              onClick={() => startMock('PTE', difficulty)}
              className="w-fit rounded-xl bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3E0261]"
            >
              Start PTE ({difficulty})
            </button>
          </div>
        </div>
      </div>

      {latestResult && (
        <div className="rounded-2xl border-2 border-[#FFB025] bg-[#F6F0FA] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ProgressRing
                pct={
                  latestResult.examType === 'IELTS'
                    ? Math.round((latestResult.overallScore / 9) * 100)
                    : Math.round((latestResult.overallScore / 90) * 100)
                }
                label={latestResult.examType === 'IELTS' ? `${latestResult.overallScore}` : `${latestResult.overallScore}`}
                sublabel={latestResult.examType === 'IELTS' ? 'Band' : '/90'}
                accentColor="#FFB025"
              />
              <div>
                <p className="text-xs font-semibold text-[#B57400] inline-flex items-center gap-1">
                  <ShieldAlert className="h-3.5 w-3.5" /> Estimated Mock Result — Not Official
                </p>
                <h3 className="font-display text-2xl font-bold text-[#520380] tabular-nums">
                  {latestResult.testTitle}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleIssueMockCert(latestResult)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#520380] px-4 py-2.5 text-xs font-semibold text-white"
            >
              <Award className="h-4 w-4 text-[#FFB025]" />
              Issue Mock Certificate
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm tabular-nums">
            <div className="rounded-lg bg-white p-3 border border-[#E7E3EC]">Listening: <strong>{latestResult.listeningScore}</strong></div>
            <div className="rounded-lg bg-white p-3 border border-[#E7E3EC]">Reading: <strong>{latestResult.readingScore}</strong></div>
            <div className="rounded-lg bg-white p-3 border border-[#E7E3EC]">Writing: <strong>{latestResult.writingScore}</strong></div>
            <div className="rounded-lg bg-white p-3 border border-[#E7E3EC]">Speaking: <strong>{latestResult.speakingScore}</strong></div>
          </div>
          <p className="text-sm text-[#1C1524]">{latestResult.feedbackSummary}</p>
          {reviewDetails.length > 0 && (
            <div className="rounded-xl bg-white border border-[#E7E3EC] p-4 space-y-1.5 text-xs text-[#5C5366]">
              <div className="font-bold text-[#520380] mb-1">Answer Key &amp; Explanations</div>
              {reviewDetails.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {mockAttempts.length > 0 && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#1C1524]">Previous Attempts Comparison</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7E3EC] text-xs text-[#5C5366]">
                <tr>
                  <th className="py-2 pr-4">Test</th>
                  <th className="py-2 px-3">Level</th>
                  <th className="py-2 px-3">Est. Overall</th>
                  <th className="py-2 px-3">L</th>
                  <th className="py-2 px-3">R</th>
                  <th className="py-2 px-3">W</th>
                  <th className="py-2 px-3">S</th>
                  <th className="py-2 pl-3 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3EC] tabular-nums">
                {mockAttempts.map((a) => (
                  <tr key={a.attemptId}>
                    <td className="py-3 pr-4 font-medium text-[#1C1524]">{a.testTitle}</td>
                    <td className="py-3 px-3 text-xs font-semibold text-[#5C5366]">{a.difficulty || 'Medium'}</td>
                    <td className="py-3 px-3 font-semibold text-[#520380]">
                      {a.examType === 'IELTS' ? `Band ${a.overallScore}` : `${a.overallScore}/90`}
                    </td>
                    <td className="py-3 px-3">{a.listeningScore}</td>
                    <td className="py-3 px-3">{a.readingScore}</td>
                    <td className="py-3 px-3">{a.writingScore}</td>
                    <td className="py-3 px-3">{a.speakingScore}</td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleIssueMockCert(a)}
                        className="text-xs font-semibold text-[#520380] hover:underline"
                      >
                        Issue PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
