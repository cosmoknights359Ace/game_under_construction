import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../engine/audioEngine';
import type { StoryDecision } from '../engine/storyTypes';

interface ChoiceOverlayProps {
  decision: StoryDecision;
  paused: boolean;
  onSelectChoice: (choiceIndex: number | 'timeout') => void;
}

export function ChoiceOverlay({ decision, paused, onSelectChoice }: ChoiceOverlayProps) {
  const durationMs = (decision.durationSeconds ?? 0) * 1000;
  const hasTimer = durationMs > 0;

  const remainingMsRef = useRef(durationMs);
  const barRef = useRef<HTMLDivElement | null>(null);
  const resolvedRef = useRef(false);
  const onSelectRef = useRef(onSelectChoice);
  onSelectRef.current = onSelectChoice;

  const [displaySeconds, setDisplaySeconds] = useState(
    hasTimer ? (durationMs / 1000).toFixed(1) : ''
  );
  const [isUrgent, setIsUrgent] = useState(false);

  // Reset countdown when a new decision starts
  useEffect(() => {
    remainingMsRef.current = durationMs;
    resolvedRef.current = false;
    setDisplaySeconds(hasTimer ? (durationMs / 1000).toFixed(1) : '');
    setIsUrgent(false);
    if (barRef.current) {
      barRef.current.style.transform = 'scaleX(1)';
    }
  }, [decision.id, durationMs, hasTimer]);

  // Smooth 60fps compositor-driven countdown + heartbeat audio cadence
  useEffect(() => {
    if (!hasTimer || paused) {
      audioEngine.stopTimerTension();
      return;
    }

    audioEngine.startTimerTension(() =>
      durationMs > 0 ? remainingMsRef.current / durationMs : 0
    );

    let rafId = 0;
    let lastTs = performance.now();
    let lastText = '';

    const tick = (now: number) => {
      const dt = Math.min(now - lastTs, 100);
      lastTs = now;

      remainingMsRef.current = Math.max(0, remainingMsRef.current - dt);
      const ratio = durationMs > 0 ? remainingMsRef.current / durationMs : 0;

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
      }

      const nextText = (remainingMsRef.current / 1000).toFixed(1);
      if (nextText !== lastText) {
        lastText = nextText;
        setDisplaySeconds(nextText);
      }

      if (ratio <= 0.4) {
        setIsUrgent(true);
      }

      if (remainingMsRef.current <= 0 && !resolvedRef.current) {
        resolvedRef.current = true;
        audioEngine.stopTimerTension();
        onSelectRef.current('timeout');
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      audioEngine.stopTimerTension();
    };
  }, [decision.id, durationMs, hasTimer, paused]);

  // Keyboard shortcuts 1, 2, 3 for instant cinematic choices
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused || resolvedRef.current) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < decision.choices.length) {
        e.preventDefault();
        resolvedRef.current = true;
        audioEngine.stopTimerTension();
        onSelectRef.current(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [decision.choices.length, paused]);

  const handleClick = (idx: number) => {
    if (paused || resolvedRef.current) return;
    resolvedRef.current = true;
    audioEngine.stopTimerTension();
    onSelectChoice(idx);
  };

  return (
    <div
      data-testid="choice-overlay"
      className="pointer-events-auto absolute inset-x-0 bottom-[148px] sm:bottom-[170px] z-30 px-4 sm:px-8"
    >
      <div className="w-full max-w-4xl mx-auto">
        {/* Shrinking Countdown Bar */}
        {hasTimer && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-[11px] tracking-[0.14em] uppercase mb-1.5">
              <span className={isUrgent ? 'text-[#eb5b52] font-medium' : 'text-[#d4a35d]'}>
                {isUrgent ? 'Decide Now' : 'Time Remaining'}
              </span>
              <span
                data-testid="choice-timer"
                className={`font-mono tabular-nums font-medium ${
                  isUrgent ? 'text-[#f0675e]' : 'text-[#eceae4]'
                }`}
              >
                {displaySeconds}s
              </span>
            </div>
            <div className="h-[4px] w-full bg-white/12 overflow-hidden">
              <div
                ref={barRef}
                data-testid="choice-timer-bar"
                className={`h-full w-full origin-center transition-colors duration-300 ${
                  isUrgent
                    ? 'bg-gradient-to-r from-[#b91c1c] via-[#ef4444] to-[#b91c1c]'
                    : 'bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#b45309]'
                }`}
                style={{ transform: 'scaleX(1)', willChange: 'transform' }}
              />
            </div>
          </div>
        )}

        {/* 3 Decision Buttons */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3"
          role="group"
          aria-label={decision.title}
        >
          {decision.choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => handleClick(idx)}
              className="group relative flex items-start gap-3 text-left px-4 py-3 sm:py-3.5 min-h-[54px] bg-[#0b0f16]/90 hover:bg-[#171d27]/95 border border-white/16 hover:border-[#e3a857]/75 text-[#f0ede6] shadow-[0_12px_28px_rgba(0,0,0,0.72)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3a857] cursor-pointer"
            >
              <span className="font-mono text-xs tabular-nums text-[#e3a857] group-hover:text-amber-300 pt-0.5 shrink-0">
                {idx + 1}
              </span>
              <span className="text-[13.5px] sm:text-[14px] leading-snug font-medium text-[#eceae4] group-hover:text-white">
                {choice.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
