import { RotateCcw } from 'lucide-react';
import type {
  EndingId,
  EngineState,
  StoryDefinition,
  StoryEnding,
} from '../engine/storyTypes';

interface EndingScreenProps {
  story: StoryDefinition;
  engineState: EngineState;
  ending: StoryEnding;
  discoveredEndings: EndingId[];
  onReplay: () => void;
  onReturnTitle: () => void;
}

export function EndingScreen({
  story,
  engineState,
  ending,
  discoveredEndings,
  onReplay,
  onReturnTitle,
}: EndingScreenProps) {
  const accentColor =
    ending.tone === 'trust'
      ? '#d99a4e'
      : ending.tone === 'tension'
        ? '#dc4c46'
        : '#8c99ad';

  const allEndingList = Object.values(story.endings);
  const decisionMap = new Map(engineState.decisions.map((d) => [d.decisionId, d]));

  const trustLabel =
    engineState.trust >= 3
      ? 'High'
      : engineState.trust >= 0
        ? 'Guarded'
        : 'Broken';
  const tensionLabel =
    engineState.tension >= 7
      ? 'Critical'
      : engineState.tension >= 4
        ? 'Volatile'
        : 'Contained';

  return (
    <main
      data-testid="ending-screen"
      className="relative w-full h-full bg-[#07090d] text-[#eceae4] overflow-y-auto"
    >
      {/* Subtle top atmospheric glow matched to ending tone */}
      <div
        className="fixed inset-x-0 top-0 h-72 pointer-events-none opacity-30"
        style={{
          background: `radial-gradient(ellipse 65% 100% at 50% 0%, ${accentColor} 0%, transparent 72%)`,
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-10 py-8 sm:py-12">
        {/* Header / Ending Outcome */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-white/10">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.16em] uppercase text-[#98a1b0] mb-2">
              Ending Reached · {discoveredEndings.length} of {allEndingList.length} Endings Discovered
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.05em] uppercase text-[#f4f2ec] leading-none mb-2">
              {ending.title}
            </h1>
            <p
              className="font-display text-lg sm:text-xl tracking-[0.1em] uppercase mb-4"
              style={{ color: accentColor }}
            >
              {ending.subtitle}
            </p>
            <p className="text-sm sm:text-[15.5px] leading-relaxed text-[#c9c5bc]">
              {ending.epilogue}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              data-start="true"
              onClick={onReplay}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#d99a4e] hover:bg-[#e5aa62] text-[#090b0f] font-display text-base font-semibold tracking-[0.12em] uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Replay Scene
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="px-4 py-3 bg-[#11161f] hover:bg-[#19202d] border border-white/12 text-[#d4d0c7] text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99a4e] cursor-pointer whitespace-nowrap"
            >
              Title Screen
            </button>
          </div>
        </header>

        {/* Final Hidden State Reveal (Trust & Tension) */}
        <section
          aria-label="Final relationship state"
          className="grid grid-cols-2 sm:grid-cols-3 gap-6 py-6 border-b border-white/10"
        >
          <div>
            <p className="text-[11px] tracking-[0.14em] uppercase text-[#8f98a7] mb-1">
              Final Trust
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#eceae4]">
              {engineState.trust > 0 ? `+${engineState.trust}` : engineState.trust}{' '}
              <span className="font-sans text-xs font-normal text-[#a9b1be]">· {trustLabel}</span>
            </p>
          </div>

          <div>
            <p className="text-[11px] tracking-[0.14em] uppercase text-[#8f98a7] mb-1">
              Final Tension
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#eceae4]">
              {engineState.tension}/10{' '}
              <span className="font-sans text-xs font-normal text-[#a9b1be]">· {tensionLabel}</span>
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <p className="text-[11px] tracking-[0.14em] uppercase text-[#8f98a7] mb-1">
              Timed Decisions
            </p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#eceae4]">
              {engineState.decisions.filter((d) => !d.timedOut).length}/{engineState.decisions.length}{' '}
              <span className="font-sans text-xs font-normal text-[#a9b1be]">
                answered in time
              </span>
            </p>
          </div>
        </section>

        {/* Detroit-Inspired Decision Flowchart */}
        <section aria-label="Decision flowchart" className="pt-7">
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <h2 className="font-display text-2xl font-semibold tracking-[0.08em] uppercase text-[#f0ede6]">
              Scene Flowchart
            </h2>
            <p className="text-xs text-[#8f98a7]">
              Highlighted nodes mark your path through District 9
            </p>
          </div>

          <ol className="relative space-y-5">
            {story.flowchartSpine.map((step, index) => {
              const recorded = decisionMap.get(step.decisionId);
              const nodeWithDecision = Object.values(story.nodes).find(
                (n) => n.decision?.id === step.decisionId
              );
              const allChoices = nodeWithDecision?.decision?.choices ?? [];

              return (
                <li
                  key={step.decisionId}
                  className="relative pl-9 sm:pl-12"
                >
                  {/* Vertical spine connector */}
                  {index < story.flowchartSpine.length && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[13px] sm:left-[15px] top-7 bottom-[-24px] w-[1px] bg-white/15"
                    />
                  )}

                  {/* Diamond decision node marker */}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 sm:left-0.5 top-1.5 w-7 h-7 flex items-center justify-center"
                  >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path
                        d="M10 1.5L18.5 10L10 18.5L1.5 10L10 1.5Z"
                        fill={recorded ? '#0e131b' : '#090c11'}
                        stroke={recorded?.timedOut ? '#dc4c46' : '#d99a4e'}
                        strokeWidth="1.5"
                      />
                      <circle
                        cx="10"
                        cy="10"
                        r="3"
                        fill={recorded?.timedOut ? '#dc4c46' : '#d99a4e'}
                      />
                    </svg>
                  </span>

                  <div className="pb-1">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                      <span className="font-mono text-xs tabular-nums text-[#d99a4e]">
                        {step.stepLabel}
                      </span>
                      <h3 className="font-display text-lg font-semibold tracking-[0.06em] uppercase text-[#eceae4]">
                        {step.title}
                      </h3>
                      {recorded?.timedOut && (
                        <span className="text-xs font-medium text-[#e6615a]">
                          · Timed Out (Stayed Silent)
                        </span>
                      )}
                    </div>

                    {/* Branch options row showing chosen path + unchosen shadows */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {allChoices.map((choice) => {
                        const isPicked = recorded?.choiceId === choice.id;
                        return (
                          <div
                            key={choice.id}
                            className={`px-3.5 py-2.5 border text-xs leading-snug ${
                              isPicked
                                ? 'bg-[#141a24] border-[#d99a4e]/75 text-[#f3f1eb]'
                                : 'bg-[#0b0e14]/70 border-white/8 text-[#6f7887]'
                            }`}
                          >
                            <p className="font-medium mb-1">{choice.summary}</p>
                            {isPicked && recorded?.toast && (
                              <p className="text-[11px] text-[#d99a4e]">{recorded.toast}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {recorded?.timedOut && (
                      <div className="mt-2 px-3.5 py-2 bg-[#1c1012] border border-[#dc4c46]/65 text-xs text-[#f2c5c3]">
                        <span className="font-medium">Hidden Fallback:</span> {recorded.summary}
                        {recorded.toast ? ` — ${recorded.toast}` : ''}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}

            {/* Final Ending Branches Row */}
            <li className="relative pl-9 sm:pl-12 pt-1">
              <span
                aria-hidden="true"
                className="absolute left-0 sm:left-0.5 top-2 w-7 h-7 flex items-center justify-center"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <rect
                    x="3"
                    y="3"
                    width="14"
                    height="14"
                    fill={accentColor}
                    fillOpacity="0.22"
                    stroke={accentColor}
                    strokeWidth="1.6"
                  />
                  <rect x="7.5" y="7.5" width="5" height="5" fill={accentColor} />
                </svg>
              </span>

              <div className="mb-2.5">
                <span className="font-mono text-xs tabular-nums text-[#98a1b0] mr-2.5">END</span>
                <span className="font-display text-lg font-semibold tracking-[0.06em] uppercase text-[#eceae4]">
                  Resolution Branches
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {allEndingList.map((item) => {
                  const isCurrent = item.id === ending.id;
                  const isUnlocked = discoveredEndings.includes(item.id);
                  const borderAccent = isCurrent
                    ? item.tone === 'trust'
                      ? 'border-[#d99a4e] bg-[#161a22]'
                      : item.tone === 'tension'
                        ? 'border-[#dc4c46] bg-[#1b1114]'
                        : 'border-[#94a3b8] bg-[#141922]'
                    : isUnlocked
                      ? 'border-white/16 bg-[#0e121a]'
                      : 'border-white/8 bg-[#090c11]/70';

                  return (
                    <div key={item.id} className={`px-4 py-3 border ${borderAccent}`}>
                      <p className="text-[11px] tracking-[0.12em] uppercase text-[#949dab] mb-0.5">
                        {isCurrent ? 'Reached This Run' : isUnlocked ? 'Unlocked' : 'Undiscovered'}
                      </p>
                      <p
                        className={`font-display text-lg font-semibold tracking-[0.05em] uppercase ${
                          isCurrent || isUnlocked ? 'text-[#f1efe9]' : 'text-[#5b6472]'
                        }`}
                      >
                        {isCurrent || isUnlocked ? item.title : 'Locked Branch'}
                      </p>
                      <p className="text-xs text-[#8f98a7] mt-0.5">
                        {isCurrent || isUnlocked ? item.subtitle : 'Replay with different choices'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
