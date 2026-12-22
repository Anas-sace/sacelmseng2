import React, { useEffect } from 'react';
import { Award, Sparkles, Trophy, X, CheckCircle2 } from 'lucide-react';
import type { AchievementPayload } from '../types';

const CONFETTI_PIECES = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 98}%`,
  delay: `${(i % 7) * 0.08}s`,
  duration: `${2.2 + (i % 5) * 0.35}s`,
  color:
    i % 4 === 0
      ? '#520380'
      : i % 4 === 1
      ? '#FFB025'
      : i % 4 === 2
      ? '#8B3FC2'
      : '#10B981',
  size: 7 + (i % 4) * 2.5,
  round: i % 3 === 0,
}));

export const AchievementCelebration: React.FC<{
  achievement: AchievementPayload | null;
  onClose: () => void;
}> = ({ achievement, onClose }) => {
  useEffect(() => {
    if (!achievement) return;
    const t = window.setTimeout(onClose, 5200);
    return () => window.clearTimeout(t);
  }, [achievement, onClose]);

  if (!achievement) return null;

  const isGold = achievement.tone === 'gold';
  const isEmerald = achievement.tone === 'emerald';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {/* Confetti shower */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {CONFETTI_PIECES.map((c) => (
          <span
            key={c.id}
            className="animate-sace-confetti absolute top-0 block"
            style={{
              left: c.left,
              width: `${c.size}px`,
              height: `${c.round ? c.size : c.size * 0.55}px`,
              borderRadius: c.round ? '9999px' : '2px',
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.duration,
            }}
          />
        ))}
      </div>

      {/* Achievement card */}
      <div className="pointer-events-auto animate-sace-pop relative w-full max-w-sm rounded-2xl border-2 border-[#FFB025] bg-white shadow-2xl overflow-hidden text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration"
          className="absolute top-3 right-3 h-7 w-7 inline-flex items-center justify-center rounded-full bg-white/80 text-[#5C5366] hover:text-[#1C1524] z-10"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className={`px-6 pt-7 pb-6 text-white relative overflow-hidden ${
            isGold ? 'bg-[#520380]' : isEmerald ? 'bg-emerald-700' : 'bg-[#520380]'
          }`}
        >
          <div className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full bg-[#FFB025]/35" />
          <div className="relative mx-auto h-16 w-16 flex items-center justify-center">
            <span className="animate-sace-pulse-ring absolute inset-0 rounded-full bg-[#FFB025]/50" />
            <span className="relative h-14 w-14 rounded-full bg-[#FFB025] text-[#1C1524] flex items-center justify-center shadow-lg animate-sace-float">
              {isGold ? (
                <Trophy className="h-7 w-7" />
              ) : isEmerald ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <Award className="h-7 w-7" />
              )}
            </span>
          </div>
          <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide uppercase text-[#FFB025]">
            <Sparkles className="h-3 w-3" />
            {achievement.badgeLabel}
          </div>
          <h3 className="mt-2 font-display text-xl font-bold leading-snug">
            {achievement.title}
          </h3>
        </div>

        <div className="px-6 py-4 space-y-3 bg-white">
          <p className="text-sm text-[#5C5366] leading-relaxed">{achievement.subtitle}</p>
          {achievement.xpEarned ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF8E6] border border-[#FFB025]/50 px-3 py-1 text-xs font-bold text-[#520380] animate-sace-shimmer">
              +{achievement.xpEarned} SACE Achievement XP
            </div>
          ) : null}
          <div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#520380] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3B025C] transition-colors"
            >
              Keep Learning
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/** Animated circular SVG progress ring for student milestones and achievements. */
export const ProgressRing: React.FC<{
  pct: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  accentColor?: string;
}> = ({ pct, size = 76, strokeWidth = 7, label, sublabel, accentColor = '#520380' }) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#F0EBF5"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="font-display text-sm font-bold text-[#1C1524] tabular-nums">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && <span className="text-[9px] font-medium text-[#5C5366]">{sublabel}</span>}
      </div>
    </div>
  );
};
