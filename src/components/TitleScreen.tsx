import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { resolveVisualAsset } from '../engine/assetResolver';
import type { BackgroundAsset, EndingId } from '../engine/storyTypes';

interface TitleScreenProps {
  title: string;
  subtitle: string;
  backgroundAsset: BackgroundAsset;
  discoveredEndings: EndingId[];
  totalEndings: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}

export function TitleScreen({
  title,
  subtitle,
  backgroundAsset,
  discoveredEndings,
  totalEndings,
  muted,
  onToggleMute,
  onStart,
}: TitleScreenProps) {
  const resolvedBg = resolveVisualAsset(backgroundAsset.customPath, backgroundAsset.fallbackSrc);

  // Title-to-Start handshake: Enter or Space immediately starts gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const active = document.activeElement;
        if (active && active.getAttribute('data-mute-btn') === 'true') return;
        e.preventDefault();
        onStart();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart, onToggleMute]);

  return (
    <main className="relative w-full h-full flex items-center justify-center bg-[#050608] overflow-hidden select-none">
      {/* 16:9 Key-Art Cinema Stage */}
      <div className="relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] min-h-full sm:min-h-0 aspect-video bg-[#080a0e] overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.95)]">
        {/* Slow-zooming Key Art Backdrop */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ background: backgroundAsset.gradientFallback }}
        >
          {resolvedBg.url && (
            <img
              src={resolvedBg.url}
              alt="Rain-soaked neo-noir safe house with a locked briefcase under a drop lamp"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover animate-ken-burns"
            />
          )}
          {/* Asymmetric Left-Third Shadow Scrim for Crisp Negative Space */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(95deg, rgba(6,8,12,0.94) 0%, rgba(6,8,12,0.82) 34%, rgba(6,8,12,0.34) 64%, rgba(6,8,12,0.55) 100%)',
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none bg-gradient-to-t from-[#05070a]/90 to-transparent" />
          <div className="absolute inset-0 pointer-events-none film-grain opacity-45" />
        </div>

        {/* Top-Right Compact Audio Control */}
        <div className="absolute top-5 right-5 sm:top-7 sm:right-7 z-20">
          <button
            type="button"
            data-mute-btn="true"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#0b0f15]/80 hover:bg-[#161d27]/90 border border-white/14 text-[#dcd7cd] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3a857] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#9ea7b4]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#e3a857]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Left-Third Asymmetric Title Lockup & Primary CTA */}
        <div className="relative z-10 h-full flex flex-col justify-between px-7 sm:px-14 py-9 sm:py-12">
          <div className="h-4" aria-hidden="true" />

          <div className="max-w-md">
            {/* Bespoke Inline SVG Noir Title Lockup */}
            <div className="mb-5">
              <svg
                viewBox="0 0 420 132"
                className="w-[300px] sm:w-[400px] h-auto overflow-visible"
                role="img"
                aria-label={title}
              >
                {/* Architectural hairline frame & brass tumbler accent */}
                <line x1="0" y1="12" x2="54" y2="12" stroke="#d99a4e" strokeWidth="2" />
                <rect x="62" y="8" width="8" height="8" transform="rotate(45 66 12)" fill="#d99a4e" />
                <line x1="78" y1="12" x2="210" y2="12" stroke="rgba(236,234,228,0.22)" strokeWidth="1" />

                <text
                  x="0"
                  y="62"
                  fill="#eceae4"
                  fontFamily="'Barlow Condensed', sans-serif"
                  fontWeight="700"
                  fontSize="58"
                  letterSpacing="6"
                >
                  THE SAFE
                </text>
                <text
                  x="0"
                  y="118"
                  fill="#e3a857"
                  fontFamily="'Barlow Condensed', sans-serif"
                  fontWeight="700"
                  fontSize="58"
                  letterSpacing="10"
                >
                  HOUSE
                </text>

                {/* Subtle briefcase lock notch graphic */}
                <g transform="translate(232, 74)" opacity="0.72">
                  <rect x="0" y="14" width="32" height="24" rx="1.5" fill="none" stroke="#eceae4" strokeWidth="1.5" />
                  <path d="M9 14 V8 C9 3.5 23 3.5 23 8 V14" fill="none" stroke="#d99a4e" strokeWidth="1.5" />
                  <circle cx="16" cy="25" r="2.2" fill="#d99a4e" />
                </g>
              </svg>
            </div>

            <p className="text-sm sm:text-[15px] text-[#c7c3ba] leading-relaxed mb-8 max-w-sm">
              {subtitle}
            </p>

            <div className="flex items-center gap-5">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="px-7 py-3.5 bg-[#d99a4e] hover:bg-[#e5aa62] active:bg-[#c88a3e] text-[#090b0f] font-display text-lg font-semibold tracking-[0.14em] uppercase transition-colors duration-150 shadow-[0_14px_34px_rgba(0,0,0,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap shrink-0"
              >
                Begin Scene
              </button>

              {discoveredEndings.length > 0 && (
                <span className="text-xs font-mono tabular-nums tracking-[0.08em] text-[#a9b1be] whitespace-nowrap">
                  {discoveredEndings.length} / {totalEndings} Endings Found
                </span>
              )}
            </div>
          </div>

          {/* Flat, borderless single-line control hint in bottom safe margin */}
          <p className="text-[11px] sm:text-xs tracking-[0.1em] text-[#98a0ad]">
            Click or Space Advance · 1–3 Choose · M Audio · Esc Pause
          </p>
        </div>
      </div>
    </main>
  );
}
