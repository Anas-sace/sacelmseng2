import React, { useState, useEffect } from 'react';
import {
  Loader2,
  Send,
  CheckCircle2,
  Target,
  Sparkles,
  BookOpen,
  Mic,
  Headphones,
  PenTool,
  MessageSquare,
  Volume2,
  Award,
} from 'lucide-react';
import {
  PRACTICE_TALK_SCENARIOS,
  PRACTICE_SPEAK_PROMPTS,
  PRONUNCIATION_DRILLS,
  PRACTICE_READINGS,
  PRACTICE_LISTENINGS,
  PRACTICE_GRAMMAR_VOCAB,
} from '../data/assessments';
import {
  sendTalkMessage,
  evaluateSpeaking,
  evaluateWriting,
  type SpeakingEvalResponse,
  type WritingEvalResponse,
} from '../lib/api';
import { savePracticeSession, logUserActivity } from '../lib/store';
import { AudioRecorderButton, PlaySpeechButton } from '../components/AudioRecorderButton';
import { ProgressRing } from '../components/AchievementCelebration';
import { SaceBrochureCurveHeader } from '../components/BrochureMotifs';
import { useApp } from '../context/AppContext';
import type { ExamDifficulty } from '../types';

type LabModule = 'Talk' | 'Speak' | 'Pronunciation' | 'Read' | 'Listen' | 'Write' | 'Grammar';

const MODULES: { id: LabModule; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Talk', label: 'Talk', icon: MessageSquare },
  { id: 'Speak', label: 'Speak', icon: Mic },
  { id: 'Pronunciation', label: 'Pronunciation', icon: Volume2 },
  { id: 'Read', label: 'Read', icon: BookOpen },
  { id: 'Listen', label: 'Listen', icon: Headphones },
  { id: 'Write', label: 'Write', icon: PenTool },
  { id: 'Grammar', label: 'Grammar', icon: Target },
];

export const PracticeLabTab: React.FC<{ initialModule?: string }> = ({ initialModule }) => {
  const {
    firebaseUser,
    profile,
    practiceSessions,
    refreshUserData,
    showToast,
    triggerAchievement,
  } = useApp();

  const [module, setModule] = useState<LabModule>(() => {
    const valid = MODULES.map((m) => m.id);
    if (initialModule && valid.includes(initialModule as LabModule)) {
      return initialModule as LabModule;
    }
    return 'Talk';
  });
  const [level, setLevel] = useState<ExamDifficulty>('Medium');

  useEffect(() => {
    const valid = MODULES.map((m) => m.id);
    if (initialModule && valid.includes(initialModule as LabModule)) {
      setModule(initialModule as LabModule);
    }
  }, [initialModule]);

  // Talk state
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = PRACTICE_TALK_SCENARIOS[scenarioIdx] || PRACTICE_TALK_SCENARIOS[0];
  const [chat, setChat] = useState<{ role: 'user' | 'assistant'; text: string; tip?: string; phrases?: string[] }[]>([
    { role: 'assistant', text: scenario.starter },
  ]);
  const [talkInput, setTalkInput] = useState('');
  const [talkBusy, setTalkBusy] = useState(false);

  // Speak state
  const speakPrompt =
    PRACTICE_SPEAK_PROMPTS.find((p) => p.difficulty === level) || PRACTICE_SPEAK_PROMPTS[0];
  const [speakAudio, setSpeakAudio] = useState<{ audioBase64: string; mimeType: string; durationSeconds: number } | null>(null);
  const [speakText, setSpeakText] = useState('');
  const [speakResult, setSpeakResult] = useState<SpeakingEvalResponse | null>(null);
  const [speakBusy, setSpeakBusy] = useState(false);

  // Pronunciation state
  const pronDrill =
    PRONUNCIATION_DRILLS.find((d) => d.difficulty === level) || PRONUNCIATION_DRILLS[0];
  const [pronAudio, setPronAudio] = useState<{ audioBase64: string; mimeType: string; durationSeconds: number } | null>(null);
  const [pronText, setPronText] = useState('');
  const [pronResult, setPronResult] = useState<SpeakingEvalResponse | null>(null);
  const [pronBusy, setPronBusy] = useState(false);

  // Read & Listen state
  const reading = PRACTICE_READINGS.find((r) => r.difficulty === level) || PRACTICE_READINGS[0];
  const listening = PRACTICE_LISTENINGS.find((l) => l.difficulty === level) || PRACTICE_LISTENINGS[0];
  const grammarItems = PRACTICE_GRAMMAR_VOCAB.filter((g) => g.difficulty === level);
  const activeGrammar = grammarItems.length > 0 ? grammarItems : PRACTICE_GRAMMAR_VOCAB;

  const [readAns, setReadAns] = useState<Record<number, number>>({});
  const [readDone, setReadDone] = useState(false);
  const [readScore, setReadScore] = useState<number | null>(null);
  const [listenAns, setListenAns] = useState<Record<number, number>>({});
  const [listenDone, setListenDone] = useState(false);
  const [listenScore, setListenScore] = useState<number | null>(null);

  // Write state
  const [writeKind, setWriteKind] = useState<'Paragraph' | 'Essay' | 'Email'>('Email');
  const [writeInput, setWriteInput] = useState('');
  const [writeResult, setWriteResult] = useState<WritingEvalResponse | null>(null);
  const [writeBusy, setWriteBusy] = useState(false);

  // Grammar state
  const [gvAns, setGvAns] = useState<Record<string, number>>({});
  const [gvDone, setGvDone] = useState(false);
  const [gvScore, setGvScore] = useState<number | null>(null);

  const [labError, setLabError] = useState<string | null>(null);

  const resetOnLevelChange = (next: ExamDifficulty) => {
    setLevel(next);
    setSpeakResult(null);
    setPronResult(null);
    setReadAns({});
    setReadDone(false);
    setReadScore(null);
    setListenAns({});
    setListenDone(false);
    setListenScore(null);
    setGvAns({});
    setGvDone(false);
    setGvScore(null);
    setLabError(null);
  };

  const logSession = async (
    mod: LabModule,
    promptTitle: string,
    scoreLabel: string,
    isAiEstimate: boolean,
    performancePct?: number,
    feedbackSummary?: string
  ) => {
    if (!firebaseUser) return;
    await savePracticeSession(firebaseUser.uid, {
      module: mod,
      promptTitle: `[${level}] ${promptTitle}`,
      scoreLabel,
      isAiEstimate,
      performancePct,
      feedbackSummary,
    });
    await logUserActivity({
      userId: firebaseUser.uid,
      userName: profile?.fullName || firebaseUser.displayName || '',
      userEmail: profile?.email || firebaseUser.email || '',
      action: `Completed ${mod} Practice (${level})`,
      category: 'practice',
      details: `${promptTitle} — ${scoreLabel}`,
    });
    await refreshUserData();
    if (performancePct !== undefined && performancePct >= 75) {
      triggerAchievement({
        title: `Great ${mod} Practice!`,
        subtitle: `You achieved ${performancePct}% on "${promptTitle}" (${level} level).`,
        badgeLabel: `${mod} Mastery`,
        xpEarned: performancePct >= 90 ? 40 : 25,
        tone: 'emerald',
      });
    }
  };

  const handleSendTalk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!talkInput.trim()) return;
    setLabError(null);
    const userMsg = talkInput.trim();
    const nextChat = [...chat, { role: 'user' as const, text: userMsg }];
    setChat(nextChat);
    setTalkInput('');
    setTalkBusy(true);
    try {
      const resp = await sendTalkMessage({
        scenario: `${scenario.title} (${scenario.level}) — Goal: ${scenario.goal}`,
        cefrLevel: profile?.cefrLevel && profile.cefrLevel !== 'Unassessed' ? profile.cefrLevel : 'B1',
        history: chat.map((c) => ({ role: c.role, text: c.text })),
        userMessage: userMsg,
      });
      setChat([
        ...nextChat,
        {
          role: 'assistant',
          text: resp.reply,
          tip: resp.gentleCorrection,
          phrases: resp.usefulPhrases,
        },
      ]);
      if (nextChat.length === 2) {
        logSession('Talk', scenario.title, 'Active dialogue', true, 80, resp.reply);
      }
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Conversation tutor unavailable.');
    } finally {
      setTalkBusy(false);
    }
  };

  const handleEvalSpeak = async () => {
    setLabError(null);
    setSpeakBusy(true);
    try {
      const res = await evaluateSpeaking({
        audioBase64: speakAudio?.audioBase64,
        mimeType: speakAudio?.mimeType,
        durationSeconds: speakAudio?.durationSeconds,
        transcript: speakText.trim() || undefined,
        prompt: `${speakPrompt.prompt} (Level: ${level})`,
        context: 'practice',
      });
      setSpeakResult(res);
      await logSession('Speak', speakPrompt.title, `Est. ${res.cefrEstimate} (${res.scorePct}%)`, true, res.scorePct, res.summary);
      showToast('Speaking evaluation saved.', 'success');
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Speaking evaluation failed.');
    } finally {
      setSpeakBusy(false);
    }
  };

  const handleEvalPron = async () => {
    setLabError(null);
    setPronBusy(true);
    try {
      const res = await evaluateSpeaking({
        audioBase64: pronAudio?.audioBase64,
        mimeType: pronAudio?.mimeType,
        durationSeconds: pronAudio?.durationSeconds,
        transcript: pronText.trim() || undefined,
        targetText: pronDrill.text,
        prompt: `Read aloud accurately: ${pronDrill.text}`,
        context: 'pronunciation',
      });
      setPronResult(res);
      const match = res.wordComparison?.wordMatchPct ?? res.scorePct;
      await logSession('Pronunciation', pronDrill.label, `${match}% word match`, true, match, res.summary);
      showToast('Pronunciation check complete.', 'success');
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Pronunciation evaluation failed.');
    } finally {
      setPronBusy(false);
    }
  };

  const handleEvalWrite = async () => {
    setLabError(null);
    setWriteBusy(true);
    try {
      const promptMap = {
        Paragraph:
          level === 'High'
            ? '[High · C1–C2] Write a tightly argued analytical paragraph evaluating whether micro-credentials undermine or strengthen traditional university degrees. Include hedging and one concession.'
            : level === 'Medium'
            ? '[Medium · B2] Write a structured PEEL paragraph analysing one measurable advantage and one drawback of hybrid university lectures.'
            : '[Easy · A2–B1] Write a clear paragraph explaining two practical habits that help you practise English every day.',
        Essay:
          level === 'High'
            ? '[High · C1–C2] To what extent should governments regulate algorithmic decision-making in recruitment and university admissions? Critically evaluate equity and efficiency trade-offs.'
            : level === 'Medium'
            ? '[Medium · B2] Should colleges prioritise communicative speaking labs over traditional deductive grammar lectures? Present a balanced argument with concrete examples.'
            : '[Easy · A2–B1] Is it better to study English in a small classroom or online from home? Give clear reasons and examples from your life.',
        Email:
          level === 'High'
            ? '[High · C1–C2] Write a diplomatic formal email to a project sponsor explaining a scope overrun, outlining risk mitigation steps, and proposing a revised milestone schedule.'
            : level === 'Medium'
            ? '[Medium · B2] Write a polite professional email to a colleague rescheduling a Tuesday stakeholder meeting to Thursday morning and confirming the updated agenda items.'
            : '[Easy · A2–B1] Write a friendly email to your tutor asking to move your Friday feedback session to Monday afternoon and thanking them for their help.',
      };
      const res = await evaluateWriting({
        text: writeInput.trim(),
        prompt: promptMap[writeKind],
        context: 'practice',
      });
      setWriteResult(res);
      await logSession('Write', `${writeKind} Practice`, `Est. ${res.cefrEstimate} (${res.scorePct}%)`, true, res.scorePct, res.summary);
      showToast('Writing feedback ready.', 'success');
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Writing evaluation failed.');
    } finally {
      setWriteBusy(false);
    }
  };

  const avgScore = (() => {
    const scored = practiceSessions.filter((p) => typeof p.performancePct === 'number');
    if (scored.length === 0) return 0;
    return Math.round(scored.reduce((a, b) => a + (b.performancePct || 0), 0) / scored.length);
  })();

  const writeWords = writeInput.trim().split(/\s+/).filter(Boolean).length;
  const writeTarget =
    writeKind === 'Essay'
      ? level === 'High' ? 250 : level === 'Medium' ? 200 : 140
      : writeKind === 'Paragraph'
      ? level === 'High' ? 140 : level === 'Medium' ? 110 : 80
      : level === 'High' ? 120 : level === 'Medium' ? 90 : 65;

  return (
    <div className="space-y-6">
      <SaceBrochureCurveHeader
        eyebrow="SACE Daily English Skills · 3 Difficulty Tiers"
        title="Precision Practice Lab"
        subtitle="Select Easy, Medium, or High difficulty for rigorous speaking, listening, reading, writing, pronunciation, and grammar drills. AI feedback is labelled as a study estimate."
        rightSlot={
          <div className="flex flex-col items-end gap-2">
            {practiceSessions.length > 0 && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-1.5 text-xs text-[#1C1524] shadow-sm">
                <Award className="h-4 w-4 text-[#E8A322]" />
                <span className="text-[#5C5366]">Avg accuracy:</span>
                <strong className="text-[#520380] tabular-nums">{avgScore}%</strong>
              </div>
            )}
            <div className="flex rounded-xl bg-white/95 p-1 shadow-md">
              {(['Easy', 'Medium', 'High'] as ExamDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => resetOnLevelChange(d)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    level === d
                      ? d === 'High'
                        ? 'bg-[#520380] text-white'
                        : d === 'Medium'
                        ? 'bg-[#E8A322] text-[#1C1524]'
                        : 'bg-emerald-600 text-white'
                      : 'text-[#5C5366] hover:bg-[#F6F0FA]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* Module Selector */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E7E3EC] bg-white p-1.5">
        {MODULES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setModule(id);
              setLabError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              module === id
                ? 'bg-[#520380] text-white shadow-xs'
                : 'text-[#5C5366] hover:bg-[#FAF9FC] hover:text-[#1C1524]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {labError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {labError}
        </div>
      )}

      {/* A. TALK */}
      {module === 'Talk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2.5">
            <h2 className="font-display text-sm font-bold text-[#1C1524]">Real-Life Scenarios</h2>
            {PRACTICE_TALK_SCENARIOS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScenarioIdx(idx);
                  setChat([{ role: 'assistant', text: s.starter }]);
                }}
                className={`w-full text-left rounded-xl border p-4 transition-all ${
                  idx === scenarioIdx
                    ? 'border-[#520380] bg-[#F6F0FA] shadow-xs'
                    : 'border-[#E7E3EC] bg-white hover:bg-[#FAF9FC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1C1524]">{s.title}</span>
                  <span className="text-[10px] font-bold uppercase text-[#520380] bg-white border border-[#E7E3EC] px-1.5 py-0.5 rounded">
                    {s.difficulty}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#5C5366]">CEFR {s.level} · {s.goal}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-[#E7E3EC] bg-white flex flex-col min-h-[440px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E7E3EC] bg-[#FAF9FC] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold text-[#1C1524]">{scenario.title}</div>
                <div className="text-xs text-[#5C5366]">Goal: {scenario.goal}</div>
              </div>
              <span className="text-[11px] font-semibold text-[#520380]">AI Conversation Coach</span>
            </div>

            <div className="px-5 py-2.5 bg-[#FFF8E6]/60 border-b border-[#E7E3EC] flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-[#520380]">Try saying:</span>
              {scenario.keyPhrases.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setTalkInput((prev) => (prev ? `${prev} ${p}` : p))}
                  className="rounded-md bg-white border border-[#FFB025]/50 px-2 py-0.5 text-[#1C1524] hover:bg-[#FFB025]/20"
                >
                  + {p}
                </button>
              ))}
            </div>

            <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[360px]">
              {chat.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#520380] text-white'
                        : 'bg-[#FAF9FC] border border-[#E7E3EC] text-[#1C1524]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.tip && (
                    <p className="mt-1.5 text-xs text-[#B57400] max-w-[85%] bg-[#FFF8E6] px-2.5 py-1 rounded-md">
                      <strong>Precision tip:</strong> {msg.tip}
                    </p>
                  )}
                  {msg.phrases && msg.phrases.length > 0 && (
                    <p className="mt-1 text-xs text-[#5C5366] max-w-[85%]">
                      <strong>Upgrade phrases:</strong> {msg.phrases.join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <form onSubmit={handleSendTalk} className="p-4 border-t border-[#E7E3EC] flex gap-2">
              <input
                type="text"
                value={talkInput}
                onChange={(e) => setTalkInput(e.target.value)}
                placeholder="Type your reply in English..."
                className="flex-1 rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm focus:border-[#520380] focus:outline-none"
              />
              <button
                type="submit"
                disabled={talkBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#520380] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {talkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* B. SPEAK */}
      {module === 'Speak' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase text-[#520380]">{level} Level · ~{speakPrompt.seconds}s Target</span>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1C1524]">{speakPrompt.title}</h2>
              <p className="mt-1 text-sm text-[#5C5366]">{speakPrompt.prompt}</p>
            </div>
            <div className="rounded-xl bg-[#FAF9FC] border border-[#E7E3EC] p-3 text-xs space-y-1">
              <div className="font-bold text-[#520380]">Precision Checklist</div>
              {speakPrompt.checklist.map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[#5C5366]">
                  <Sparkles className="h-3 w-3 text-[#FFB025]" /> {item}
                </div>
              ))}
            </div>
          </div>

          <AudioRecorderButton onRecorded={setSpeakAudio} />
          <textarea
            rows={3}
            value={speakText}
            onChange={(e) => setSpeakText(e.target.value)}
            placeholder="Or type your spoken response here if microphone is unavailable..."
            className="w-full rounded-lg border border-[#E7E3EC] p-3 text-sm"
          />
          <button
            type="button"
            disabled={speakBusy || (!speakAudio && speakText.trim().length < 5)}
            onClick={handleEvalSpeak}
            className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {speakBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            Evaluate Speaking
          </button>

          {speakResult && (
            <div className="rounded-xl border border-[#520380]/25 bg-[#F6F0FA] p-5 flex flex-col sm:flex-row gap-5 items-start">
              <ProgressRing pct={speakResult.scorePct} label={`${speakResult.scorePct}%`} sublabel={speakResult.cefrEstimate} />
              <div className="space-y-2 text-sm flex-1">
                <div className="font-bold text-[#520380]">
                  Estimated CEFR {speakResult.cefrEstimate} · {speakResult.measuredWordCount} words
                  {speakResult.measuredWordsPerMinute ? ` · ~${speakResult.measuredWordsPerMinute} WPM` : ''}
                </div>
                <p className="text-[#1C1524]">{speakResult.summary}</p>
                <p className="text-xs text-[#5C5366]">Transcript: “{speakResult.transcript}”</p>
                <p className="text-[11px] text-[#B57400]">{speakResult.disclaimer}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* C. PRONUNCIATION */}
      {module === 'Pronunciation' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase text-[#520380]">{level} Drill · Focus: {pronDrill.focus}</span>
            <h2 className="mt-1 font-display text-xl font-bold text-[#1C1524]">{pronDrill.label}</h2>
          </div>

          <div className="rounded-xl bg-[#FAF9FC] border border-[#E7E3EC] p-5 space-y-3">
            <p className="font-display text-lg font-medium text-[#1C1524] leading-relaxed">
              “{pronDrill.text}”
            </p>
            <PlaySpeechButton text={pronDrill.text} label="Listen to Model Pronunciation" />
          </div>

          <AudioRecorderButton onRecorded={setPronAudio} />
          <input
            type="text"
            value={pronText}
            onChange={(e) => setPronText(e.target.value)}
            placeholder="Optional: type what you read aloud to inspect word-by-word accuracy without a mic"
            className="w-full rounded-lg border border-[#E7E3EC] px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            disabled={pronBusy || (!pronAudio && pronText.trim().length < 5)}
            onClick={handleEvalPron}
            className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pronBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            Compare Word-by-Word
          </button>

          {pronResult?.wordComparison && (
            <div className="rounded-xl border border-[#E7E3EC] bg-[#FAF9FC] p-5 flex flex-col sm:flex-row gap-5 items-start">
              <ProgressRing
                pct={pronResult.wordComparison.wordMatchPct}
                accentColor={pronResult.wordComparison.wordMatchPct >= 80 ? '#10B981' : '#FFB025'}
                sublabel="Match"
              />
              <div className="space-y-3 flex-1">
                <div className="text-sm font-bold text-[#520380] tabular-nums">
                  {pronResult.wordComparison.matchedCount}/{pronResult.wordComparison.totalWords} words matched accurately
                </div>
                <div className="flex flex-wrap gap-1.5 text-sm">
                  {pronResult.wordComparison.results.map((r, i) => (
                    <span
                      key={i}
                      className={
                        r.matched
                          ? 'text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-medium'
                          : 'text-red-800 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md line-through'
                      }
                    >
                      {r.word}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-[#5C5366]">{pronResult.summary}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* D. READ */}
      {module === 'Read' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase text-[#520380]">{level} · CEFR {reading.level}</p>
              <h2 className="font-display text-xl font-bold text-[#1C1524]">{reading.title}</h2>
            </div>
            {readScore !== null && <ProgressRing pct={readScore} size={62} sublabel="Score" />}
          </div>
          <p className="text-sm text-[#1C1524] leading-relaxed bg-[#FAF9FC] border border-[#E7E3EC] rounded-xl p-5">
            {reading.passage}
          </p>
          <div className="rounded-lg bg-[#FFF8E6] border border-[#FFB025]/40 p-3 text-xs text-[#1C1524]">
            <strong className="text-[#520380]">Key Vocabulary:</strong>{' '}
            {reading.vocabulary.map((v) => `${v.word} (${v.meaning})`).join(' · ')}
          </div>
          <div className="space-y-4 pt-3 border-t border-[#E7E3EC]">
            {reading.questions.map((q, qi) => (
              <div key={qi} className="space-y-2">
                <p className="text-sm font-semibold text-[#1C1524]">{qi + 1}. {q.q}</p>
                {q.options.map((opt, oi) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setReadAns((p) => ({ ...p, [qi]: oi }))}
                    className={`block w-full text-left rounded-lg border px-3.5 py-2 text-sm transition-colors ${
                      readDone && oi === q.correct
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium'
                        : readDone && readAns[qi] === oi && oi !== q.correct
                        ? 'border-red-400 bg-red-50 text-red-800'
                        : readAns[qi] === oi
                        ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]'
                        : 'border-[#E7E3EC] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {readDone && <p className="text-xs text-[#5C5366]">💡 {q.explanation}</p>}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setReadDone(true);
              const score = Math.round(
                (reading.questions.filter((q, i) => readAns[i] === q.correct).length /
                  reading.questions.length) *
                  100
              );
              setReadScore(score);
              logSession('Read', reading.title, `${score}% objective`, false, score);
            }}
            className="rounded-lg bg-[#520380] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B025C]"
          >
            Check Answers
          </button>
        </div>
      )}

      {/* E. LISTEN */}
      {module === 'Listen' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase text-[#520380]">{level} · CEFR {listening.level}</p>
              <h2 className="font-display text-xl font-bold text-[#1C1524]">{listening.title}</h2>
            </div>
            {listenScore !== null && <ProgressRing pct={listenScore} size={62} sublabel="Score" />}
          </div>
          <PlaySpeechButton text={listening.transcript} label="Play Conversation Audio" />
          <div className="space-y-4 pt-3 border-t border-[#E7E3EC]">
            {listening.questions.map((q, qi) => (
              <div key={qi} className="space-y-2">
                <p className="text-sm font-semibold text-[#1C1524]">{qi + 1}. {q.q}</p>
                {q.options.map((opt, oi) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setListenAns((p) => ({ ...p, [qi]: oi }))}
                    className={`block w-full text-left rounded-lg border px-3.5 py-2 text-sm transition-colors ${
                      listenDone && oi === q.correct
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium'
                        : listenDone && listenAns[qi] === oi && oi !== q.correct
                        ? 'border-red-400 bg-red-50 text-red-800'
                        : listenAns[qi] === oi
                        ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]'
                        : 'border-[#E7E3EC] hover:bg-[#FAF9FC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {listenDone && <p className="text-xs text-[#5C5366]">💡 {q.explanation}</p>}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setListenDone(true);
              const score = Math.round(
                (listening.questions.filter((q, i) => listenAns[i] === q.correct).length /
                  listening.questions.length) *
                  100
              );
              setListenScore(score);
              logSession('Listen', listening.title, `${score}% objective`, false, score);
            }}
            className="rounded-lg bg-[#520380] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B025C]"
          >
            Check Answers
          </button>
        </div>
      )}

      {/* F. WRITE */}
      {module === 'Write' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['Email', 'Paragraph', 'Essay'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setWriteKind(k);
                    setWriteResult(null);
                  }}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${
                    writeKind === k ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]' : 'border-[#E7E3EC] text-[#5C5366]'
                  }`}
                >
                  {k} Writing
                </button>
              ))}
            </div>
            <span className={`text-xs font-semibold tabular-nums ${writeWords >= writeTarget ? 'text-emerald-700' : 'text-[#5C5366]'}`}>
              {writeWords} / {writeTarget}+ target words
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F6F0FA]">
            <div
              className={`h-full rounded-full transition-all ${writeWords >= writeTarget ? 'bg-emerald-600' : 'bg-[#520380]'}`}
              style={{ width: `${Math.min(100, (writeWords / writeTarget) * 100)}%` }}
            />
          </div>
          <p className="text-sm text-[#1C1524] bg-[#FAF8FC] border border-[#E4DCEB] rounded-lg p-3.5">
            {writeKind === 'Email' &&
              (level === 'High'
                ? 'Write a diplomatic formal email to a project sponsor explaining a scope overrun, outlining risk mitigation steps, and proposing a revised milestone schedule.'
                : level === 'Medium'
                ? 'Write a polite professional email to a colleague rescheduling a Tuesday stakeholder meeting to Thursday morning and confirming the updated agenda items.'
                : 'Write a friendly email to your tutor asking to move your Friday feedback session to Monday afternoon and thanking them for their help.')}
            {writeKind === 'Paragraph' &&
              (level === 'High'
                ? 'Write a tightly argued analytical paragraph evaluating whether micro-credentials undermine or strengthen traditional university degrees. Include hedging and one concession.'
                : level === 'Medium'
                ? 'Write a structured PEEL paragraph analysing one measurable advantage and one drawback of hybrid university lectures.'
                : 'Write a clear paragraph explaining two practical habits that help you practise English every day.')}
            {writeKind === 'Essay' &&
              (level === 'High'
                ? 'To what extent should governments regulate algorithmic decision-making in recruitment and university admissions? Critically evaluate equity and efficiency trade-offs.'
                : level === 'Medium'
                ? 'Should colleges prioritise communicative speaking labs over traditional deductive grammar lectures? Present a balanced argument with concrete examples.'
                : 'Is it better to study English in a small classroom or online from home? Give clear reasons and examples from your life.')}
          </p>
          <textarea
            rows={7}
            value={writeInput}
            onChange={(e) => setWriteInput(e.target.value)}
            placeholder="Write your draft here..."
            className="w-full rounded-lg border border-[#E7E3EC] p-4 text-sm focus:border-[#520380] focus:outline-none"
          />
          <button
            type="button"
            disabled={writeBusy || writeInput.trim().length < 15}
            onClick={handleEvalWrite}
            className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {writeBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            Get Precision Writing Feedback
          </button>

          {writeResult && (
            <div className="rounded-xl border border-[#520380]/25 bg-[#F6F0FA] p-5 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <strong className="text-[#520380]">
                  Estimated CEFR {writeResult.cefrEstimate} · {writeResult.scorePct}%
                </strong>
                <span className="text-xs text-[#5C5366] tabular-nums">
                  Length: {writeResult.measuredWordCount} words
                </span>
              </div>
              <p className="text-[#1C1524]">{writeResult.summary}</p>
              {writeResult.mistakes.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#E7E3EC]">
                  <div className="text-xs font-bold text-[#1C1524]">Line-by-Line Corrections:</div>
                  {writeResult.mistakes.slice(0, 5).map((m, i) => (
                    <div key={i} className="text-xs text-[#5C5366] bg-white rounded-md p-2 border border-[#E7E3EC]">
                      <span className="line-through text-red-700">{m.original}</span> →{' '}
                      <strong className="text-emerald-800">{m.correction}</strong>{' '}
                      <span className="text-[#5C5366]">({m.reason})</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-[#B57400]">{writeResult.disclaimer}</p>
            </div>
          )}
        </div>
      )}

      {/* G. GRAMMAR & VOCAB */}
      {module === 'Grammar' && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase text-[#520380]">{level} Difficulty Set</span>
              <h2 className="font-display text-xl font-bold text-[#1C1524]">Grammar &amp; Vocabulary Precision Quiz</h2>
            </div>
            {gvScore !== null && <ProgressRing pct={gvScore} size={62} sublabel="Accuracy" />}
          </div>
          {activeGrammar.map((item) => (
            <div key={item.id} className="space-y-2 pb-4 border-b border-[#E7E3EC] last:border-0">
              <div className="text-xs font-semibold text-[#520380]">{item.topic}</div>
              <p className="text-sm font-medium text-[#1C1524]">{item.question}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {item.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGvAns((p) => ({ ...p, [item.id]: idx }))}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      gvDone && idx === item.correct
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                        : gvDone && gvAns[item.id] === idx && idx !== item.correct
                        ? 'border-red-400 bg-red-50 text-red-800'
                        : gvAns[item.id] === idx
                        ? 'border-[#520380] bg-[#F6F0FA] text-[#520380]'
                        : 'border-[#E7E3EC] text-[#1C1524]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {gvDone && <p className="text-xs text-[#5C5366]">💡 {item.tip}</p>}
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setGvDone(true);
              const score = Math.round(
                (activeGrammar.filter((q) => gvAns[q.id] === q.correct).length /
                  activeGrammar.length) *
                  100
              );
              setGvScore(score);
              logSession('Grammar', `Grammar & Vocab (${level})`, `${score}% objective`, false, score);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#520380] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#3B025C]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Submit &amp; Score Quiz
          </button>
        </div>
      )}

      {/* Practice History */}
      {practiceSessions.length > 0 && (
        <div className="rounded-2xl border border-[#E7E3EC] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#1C1524]">Recent Practice History</h2>
          <div className="mt-3 divide-y divide-[#E7E3EC] text-sm">
            {practiceSessions.slice(0, 8).map((ps) => (
              <div key={ps.sessionId} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#520380]">{ps.module}</span>
                  <span className="mx-2 text-[#5C5366]">·</span>
                  <span className="text-[#1C1524]">{ps.promptTitle}</span>
                </div>
                <span className="text-xs text-[#5C5366] tabular-nums">
                  <strong className="text-[#1C1524]">{ps.scoreLabel}</strong>{' '}
                  {ps.isAiEstimate ? '(AI estimate)' : '(Objective)'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
