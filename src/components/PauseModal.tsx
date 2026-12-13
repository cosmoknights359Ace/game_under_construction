import { useEffect } from 'react';

interface PauseModalProps {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  muted,
  onResume,
  onRestart,
  onQuitToTitle,
  onToggleMute,
}: PauseModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        onResume();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onResume]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#040609]/82 px-4"
    >
      <div className="w-full max-w-sm bg-[#0c1017] border border-white/14 p-7 shadow-[0_28px_70px_rgba(0,0,0,0.88)]">
        <div className="mb-6">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#d99a4e] mb-1">
            Scene Paused
          </p>
          <h2
            id="pause-title"
            className="font-display text-3xl font-semibold tracking-[0.06em] uppercase text-[#f1efe9]"
          >
            The Safe House
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 bg-[#d99a4e] hover:bg-[#e5aa62] text-[#090b0f] font-display text-base font-semibold tracking-[0.12em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            Resume Scene
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-full py-2.5 px-4 bg-[#141923] hover:bg-[#1c2330] border border-white/12 text-[#e6e3dc] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99a4e] cursor-pointer"
          >
            Audio: {muted ? 'Muted' : 'On'}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 bg-[#141923] hover:bg-[#1c2330] border border-white/12 text-[#e6e3dc] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99a4e] cursor-pointer"
          >
            Restart Scene
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full py-2.5 px-4 bg-transparent hover:bg-white/6 border border-white/10 text-[#a5adb9] hover:text-[#eceae4] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99a4e] cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
