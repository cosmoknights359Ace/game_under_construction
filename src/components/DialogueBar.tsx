import { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';

interface DialogueBarProps {
  nodeId: string;
  speaker: string;
  text: string;
  hasDecision: boolean;
  isEndingBeat: boolean;
  paused: boolean;
  onAdvance: () => void;
  onTypewriterComplete: () => void;
  onSkipSound: () => void;
}

export function DialogueBar({
  nodeId,
  speaker,
  text,
  hasDecision,
  isEndingBeat,
  paused,
  onAdvance,
  onTypewriterComplete,
  onSkipSound,
}: DialogueBarProps) {
  const [revealedCount, setRevealedCount] = useState(0);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onTypewriterComplete);
  onCompleteRef.current = onTypewriterComplete;

  const isComplete = revealedCount >= text.length;

  // Reset reveal whenever nodeId changes
  useEffect(() => {
    setRevealedCount(0);
    completedRef.current = false;
  }, [nodeId, text]);

  // Crisp typewriter interval (~24ms per character, pauses cleanly when game is paused)
  useEffect(() => {
    if (paused || revealedCount >= text.length) {
      if (revealedCount >= text.length && !completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      return;
    }

    const currentChar = text[revealedCount];
    const delay =
      currentChar === '.' || currentChar === '?' || currentChar === '!'
        ? 110
        : currentChar === ',' || currentChar === '—'
          ? 65
          : 22;

    const timer = window.setTimeout(() => {
      setRevealedCount((prev) => Math.min(text.length, prev + 1));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [paused, revealedCount, text]);

  const handleInteract = () => {
    if (paused) return;
    if (!isComplete) {
      setRevealedCount(text.length);
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
      onSkipSound();
      return;
    }
    if (!hasDecision) {
      onAdvance();
    }
  };

  // Keyboard advance/skip via Space or Enter when not paused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      // Avoid hijacking focused interactive buttons (e.g. choices or mute/pause)
      const active = document.activeElement;
      if (active && active.tagName === 'BUTTON' && active.getAttribute('data-dialogue-bar') !== 'true') {
        return;
      }
      e.preventDefault();
      handleInteract();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isNarrator = !speaker || speaker === 'Narrator';
  const displayedText = text.slice(0, revealedCount);

  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 px-4 sm:px-8 pb-4 sm:pb-6">
      <button
        type="button"
        data-dialogue-bar="true"
        data-testid="dialogue-bar"
        onClick={handleInteract}
        aria-label={
          !isComplete
            ? 'Skip dialogue typewriter'
            : hasDecision
              ? 'Choose a response above'
              : isEndingBeat
                ? 'Continue to scene summary'
                : 'Continue dialogue'
        }
        className="w-full max-w-4xl mx-auto block text-left bg-[#090c11]/86 hover:bg-[#0b0f15]/90 border border-white/12 px-5 sm:px-7 py-4 sm:py-5 shadow-[0_20px_50px_rgba(0,0,0,0.82)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-4 mb-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`font-display text-sm sm:text-base font-semibold tracking-[0.14em] uppercase ${
                isNarrator ? 'text-[#9aa3b2]' : 'text-[#e3a857]'
              }`}
            >
              {isNarrator ? 'Scene' : speaker}
            </span>
            <span className="h-[1px] w-7 bg-white/15" aria-hidden="true" />
          </div>

          <span className="text-[11px] tracking-[0.12em] uppercase text-[#8a93a2] flex items-center gap-1 whitespace-nowrap shrink-0">
            {!isComplete ? (
              'Click to skip'
            ) : hasDecision ? (
              'Select a response'
            ) : (
              <>
                {isEndingBeat ? 'View summary' : 'Continue'}
                <ChevronRight className="w-3.5 h-3.5 text-[#e3a857]" aria-hidden="true" />
              </>
            )}
          </span>
        </div>

        <p
          className={`text-[15px] sm:text-[17px] leading-[1.58] tracking-[0.01em] min-h-[3.1em] ${
            isNarrator ? 'italic text-[#d7d4cc]' : 'text-[#f3f1eb]'
          }`}
        >
          {displayedText}
          {!isComplete && (
            <span
              className="inline-block w-[2px] h-[1em] ml-0.5 align-middle bg-[#e3a857] animate-pulse"
              aria-hidden="true"
            />
          )}
        </p>
      </button>
    </div>
  );
}
