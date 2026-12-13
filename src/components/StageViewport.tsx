import { useEffect, useState } from 'react';
import { getKeyedCharacterSprite, resolveVisualAsset } from '../engine/assetResolver';
import type {
  BackgroundAsset,
  CharacterAsset,
  CharacterCue,
  CharacterExpression,
} from '../engine/storyTypes';

interface StageViewportProps {
  backgroundKey: string;
  backgroundAsset: BackgroundAsset;
  characterCue: CharacterCue | null;
  characterAsset: CharacterAsset | null;
  shakeNonce: number;
  tensionLevel: number;
  children?: React.ReactNode;
}

interface ActiveSprite {
  key: string;
  src: string | null;
  expression: CharacterExpression;
  position: 'left' | 'center' | 'right';
  accentColor: string;
  moodLabel: string;
  name: string;
  failed: boolean;
}

/**
 * Fallback silhouette portrait displayed automatically if an image path is empty
 * or fails to load, ensuring zero broken frames and immediate usability when
 * prototyping custom story scripts before dropping in final PNGs.
 */
function NoirSilhouetteFallback({
  name,
  moodLabel,
  accentColor,
  expression,
}: {
  name: string;
  moodLabel: string;
  accentColor: string;
  expression: CharacterExpression;
}) {
  return (
    <div
      className="relative flex flex-col items-center justify-end w-[290px] sm:w-[340px] h-[380px] sm:h-[440px] select-none"
      aria-label={`${name} (${moodLabel})`}
    >
      <div
        className="absolute inset-x-8 bottom-8 top-10 rounded-t-full opacity-35 blur-2xl pointer-events-none"
        style={{ background: `radial-gradient(circle, ${accentColor} 0%, transparent 72%)` }}
      />
      <svg
        viewBox="0 0 240 310"
        className="relative z-10 w-full h-full drop-shadow-[0_20px_36px_rgba(0,0,0,0.8)]"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`silGrad-${expression}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e242c" />
            <stop offset="100%" stopColor="#0b0e13" />
          </linearGradient>
        </defs>
        {/* Trench coat shoulders & silhouette */}
        <path
          d="M28 310 L44 218 C48 194 74 180 96 172 L106 154 L134 154 L144 172 C166 180 192 194 196 218 L212 310 Z"
          fill={`url(#silGrad-${expression})`}
          stroke={accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Collar lapels */}
        <path
          d="M95 172 L120 226 L145 172"
          stroke={accentColor}
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        {/* Head + noir bob hair silhouette */}
        <path
          d="M84 96 C84 62 156 62 156 96 C158 118 154 138 148 148 C138 158 102 158 92 148 C86 138 82 118 84 96 Z"
          fill="#151920"
          stroke={accentColor}
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />
        {/* Expression cue brow/eye line */}
        {expression === 'angry' && (
          <path
            d="M99 108 L113 113 M141 108 L127 113"
            stroke={accentColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}
        {expression === 'panicked' && (
          <>
            <circle cx="107" cy="112" r="3" fill={accentColor} fillOpacity="0.85" />
            <circle cx="133" cy="112" r="3" fill={accentColor} fillOpacity="0.85" />
          </>
        )}
        {expression === 'neutral' && (
          <path
            d="M101 112 L113 112 M127 112 L139 112"
            stroke={accentColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </svg>
      <div className="relative z-20 -mt-12 mb-4 px-3 py-1 bg-[#0b0e13]/90 border border-white/10 text-[11px] tracking-[0.16em] uppercase text-[#d8d3c9]">
        {name} · <span style={{ color: accentColor }}>{moodLabel}</span>
      </div>
    </div>
  );
}

export function StageViewport({
  backgroundKey,
  backgroundAsset,
  characterCue,
  characterAsset,
  shakeNonce,
  tensionLevel,
  children,
}: StageViewportProps) {
  const [bgFailed, setBgFailed] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  // Dual-slot character state for smooth crossfading between expressions
  const [currentSprite, setCurrentSprite] = useState<ActiveSprite | null>(null);
  const [previousSprite, setPreviousSprite] = useState<ActiveSprite | null>(null);

  const resolvedBg = resolveVisualAsset(backgroundAsset.customPath, backgroundAsset.fallbackSrc);

  useEffect(() => {
    setBgFailed(false);
  }, [backgroundKey, resolvedBg.url]);

  // Trigger brief impact shake whenever shakeNonce increments
  useEffect(() => {
    if (shakeNonce <= 0) return;
    setIsShaking(true);
    const id = window.setTimeout(() => setIsShaking(false), 440);
    return () => window.clearTimeout(id);
  }, [shakeNonce]);

  // Resolve + key character portrait cleanly and crossfade smoothly on expression change
  useEffect(() => {
    let cancelled = false;

    if (!characterCue || !characterAsset) {
      setPreviousSprite((prev) => currentSprite ?? prev);
      setCurrentSprite(null);
      const clearId = window.setTimeout(() => {
        if (!cancelled) setPreviousSprite(null);
      }, 360);
      return () => {
        cancelled = true;
        window.clearTimeout(clearId);
      };
    }

    const exprAsset = characterAsset.expressions[characterCue.expression];
    const resolved = resolveVisualAsset(exprAsset.customPath, exprAsset.fallbackSrc);
    const nextKey = `${characterCue.id}:${characterCue.expression}:${characterCue.position ?? 'center'}`;

    const commitSprite = (finalUrl: string | null, failed = false) => {
      if (cancelled) return;
      const nextSprite: ActiveSprite = {
        key: nextKey,
        src: finalUrl,
        expression: characterCue.expression,
        position: characterCue.position ?? 'center',
        accentColor: exprAsset.accentColor,
        moodLabel: exprAsset.moodLabel,
        name: characterAsset.name,
        failed,
      };
      setCurrentSprite((curr) => {
        if (curr && curr.key !== nextSprite.key) {
          setPreviousSprite(curr);
        }
        return nextSprite;
      });
    };

    if (!resolved.url) {
      commitSprite(null, true);
      return () => {
        cancelled = true;
      };
    }

    if (resolved.needsBackdropKeying) {
      getKeyedCharacterSprite(resolved.url)
        .then((cutoutUrl) => commitSprite(cutoutUrl, false))
        .catch(() => commitSprite(null, true));
    } else {
      commitSprite(resolved.url, false);
    }

    const fadeCleanup = window.setTimeout(() => {
      if (!cancelled) setPreviousSprite(null);
    }, 420);

    return () => {
      cancelled = true;
      window.clearTimeout(fadeCleanup);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterCue?.id, characterCue?.expression, characterCue?.position, characterAsset]);

  const positionClass = (pos: 'left' | 'center' | 'right') => {
    if (pos === 'right') return 'justify-end pr-[6%] sm:pr-[10%]';
    if (pos === 'left') return 'justify-start pl-[6%] sm:pl-[10%]';
    return 'justify-center';
  };

  // Subtle ambient red vignette intensity rises slightly only at high tension (>= 7)
  const highTensionRatio = Math.max(0, (tensionLevel - 5) / 5);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#050608] overflow-hidden select-none">
      {/* 16:9 Letterboxed / Full-Bleed Cinema Frame */}
      <div
        data-testid="cinema-stage"
        className={`relative w-full h-full max-w-[177.78vh] max-h-[56.25vw] min-h-full sm:min-h-0 aspect-video bg-[#080a0e] overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.95)] ${
          isShaking ? 'animate-stage-shake' : ''
        }`}
      >
        {/* LAYER 1: Background with slow continuous Ken Burns motion */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ background: backgroundAsset.gradientFallback }}
        >
          {resolvedBg.url && !bgFailed && (
            <img
              key={backgroundKey}
              src={resolvedBg.url}
              alt={backgroundAsset.label}
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className={`w-full h-full object-cover transition-opacity duration-700 ${
                backgroundAsset.motion === 'drift' ? 'animate-ken-burns-alt' : 'animate-ken-burns'
              }`}
            />
          )}

          {/* Optional subtle police strobe color wash on alley window scene */}
          {backgroundAsset.strobeOverlay && (
            <div
              className="absolute inset-0 pointer-events-none animate-strobe-wash"
              style={{
                background:
                  'radial-gradient(circle at 66% 52%, rgba(220,38,38,0.22) 0%, rgba(37,99,235,0.16) 42%, transparent 72%)',
              }}
            />
          )}

          {/* Cinematic Vignette + Measured Bottom Scrim */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 84% 80% at 52% 45%, transparent 32%, rgba(5,7,10,0.68) 82%, rgba(4,5,8,0.92) 100%)',
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none bg-gradient-to-t from-[#05070a]/95 via-[#05070a]/55 to-transparent" />
          <div className="absolute inset-0 pointer-events-none film-grain opacity-40" />

          {/* Subtle high-tension edge heat */}
          {highTensionRatio > 0 && (
            <div
              className="absolute inset-0 pointer-events-none transition-opacity duration-700"
              style={{
                opacity: highTensionRatio * 0.42,
                boxShadow: 'inset 0 0 130px rgba(175, 28, 32, 0.72)',
              }}
            />
          )}
        </div>

        {/* LAYER 2: Character Sprite Slot with smooth expression crossfade */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          data-testid="character-layer"
          data-expression={currentSprite?.expression ?? 'none'}
        >
          {/* Fading-out previous expression */}
          {previousSprite && (
            <div
              key={`prev-${previousSprite.key}`}
              className={`absolute inset-x-0 bottom-[13%] sm:bottom-[14%] top-[7%] flex items-end transition-opacity duration-350 opacity-0 ${positionClass(
                previousSprite.position
              )}`}
            >
              {previousSprite.src && !previousSprite.failed ? (
                <img
                  src={previousSprite.src}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full max-h-[82%] w-auto object-contain object-bottom drop-shadow-[0_24px_40px_rgba(0,0,0,0.85)]"
                />
              ) : null}
            </div>
          )}

          {/* Active character expression */}
          {currentSprite && (
            <div
              key={`curr-${currentSprite.key}`}
              className={`absolute inset-x-0 bottom-[12%] sm:bottom-[14%] top-[6%] flex items-end transition-all duration-400 opacity-100 ${positionClass(
                currentSprite.position
              )}`}
            >
              {currentSprite.src && !currentSprite.failed ? (
                <img
                  src={currentSprite.src}
                  alt={`${currentSprite.name} — ${currentSprite.moodLabel}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setCurrentSprite((s) => (s ? { ...s, failed: true } : null))
                  }
                  className="h-full max-h-[84%] w-auto object-contain object-bottom animate-character-breath drop-shadow-[0_24px_44px_rgba(0,0,0,0.88)]"
                />
              ) : (
                <NoirSilhouetteFallback
                  name={currentSprite.name}
                  moodLabel={currentSprite.moodLabel}
                  accentColor={currentSprite.accentColor}
                  expression={currentSprite.expression}
                />
              )}
            </div>
          )}
        </div>

        {/* LAYER 3: HUD, Dialogue, Timed Choices, Notifications */}
        <div className="absolute inset-0 z-20 pointer-events-none">{children}</div>
      </div>
    </div>
  );
}
