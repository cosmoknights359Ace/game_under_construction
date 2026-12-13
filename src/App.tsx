import { useCallback, useEffect, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { storyData } from './storyData.js';
import type { EndingId, EngineState, StoryDefinition } from './engine/storyTypes';
import {
  advanceDialogue,
  applyChoice,
  createInitialState,
  getCurrentNode,
  getEndingDetails,
} from './engine/storyEngine';
import { audioEngine } from './engine/audioEngine';
import { StageViewport } from './components/StageViewport';
import { DialogueBar } from './components/DialogueBar';
import { ChoiceOverlay } from './components/ChoiceOverlay';
import { ConsequenceToast } from './components/ConsequenceToast';
import { TitleScreen } from './components/TitleScreen';
import { PauseModal } from './components/PauseModal';
import { EndingScreen } from './components/EndingScreen';

type GameShellState = 'title' | 'playing' | 'paused' | 'gameover';

const story = storyData as StoryDefinition;
const STORAGE_KEY = `safehouse_discovered_endings_${story.id}`;

function loadDiscoveredEndings(): EndingId[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is EndingId => id in story.endings);
    }
  } catch {
    // Ignore storage read errors in restricted iframes
  }
  return [];
}

function saveDiscoveredEndings(endings: EndingId[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(endings));
  } catch {
    // Ignore storage write errors
  }
}

export default function App() {
  const [shellState, setShellState] = useState<GameShellState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'playing';
      }
    }
    return 'title';
  });

  const [engineState, setEngineState] = useState<EngineState>(() =>
    createInitialState(story)
  );
  const [textComplete, setTextComplete] = useState(false);
  const [shakeNonce, setShakeNonce] = useState(0);
  const [muted, setMuted] = useState(false);
  const [discoveredEndings, setDiscoveredEndings] = useState<EndingId[]>(() =>
    typeof window !== 'undefined' ? loadDiscoveredEndings() : []
  );

  const currentNode = getCurrentNode(story, engineState);
  const activeBackground = story.assets.backgrounds[currentNode.background];
  const activeCharacterAsset = currentNode.character
    ? story.assets.characters[currentNode.character.id] ?? null
    : null;
  const endingDetails = getEndingDetails(story, engineState);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  // Reset typewriter completion + trigger screenShake & sting on entering a new node
  useEffect(() => {
    setTextComplete(false);
    if (shellState === 'playing' && currentNode.screenShake) {
      setShakeNonce((n) => n + 1);
      audioEngine.playTensionSting();
    }
  }, [engineState.currentNodeId, shellState, currentNode.screenShake]);

  // Transition into gameover screen when an ending is reached
  useEffect(() => {
    if (!engineState.reachedEndingId) return;
    audioEngine.stopTimerTension();

    const reached = story.endings[engineState.reachedEndingId];
    if (reached) {
      audioEngine.playEndingChord(reached.tone);
    }

    setDiscoveredEndings((prev) => {
      if (prev.includes(engineState.reachedEndingId!)) return prev;
      const next = [...prev, engineState.reachedEndingId!];
      saveDiscoveredEndings(next);
      return next;
    });

    setShellState('gameover');
  }, [engineState.reachedEndingId]);

  // Ensure heartbeat stops cleanly on unmount
  useEffect(() => {
    return () => {
      audioEngine.stopTimerTension();
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleStartScene = useCallback(() => {
    audioEngine.unlock();
    audioEngine.stopTimerTension();
    audioEngine.playSelectionClick();
    setEngineState(createInitialState(story));
    setTextComplete(false);
    setShakeNonce(0);
    setShellState('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    audioEngine.stopTimerTension();
    audioEngine.playAdvanceTick();
    setShellState('title');
  }, []);

  const handleAdvanceDialogue = useCallback(() => {
    if (shellState !== 'playing') return;
    audioEngine.unlock();
    audioEngine.playAdvanceTick();
    setEngineState((prev) => advanceDialogue(story, prev));
  }, [shellState]);

  const handleSelectChoice = useCallback(
    (selection: number | 'timeout') => {
      if (shellState !== 'playing') return;
      audioEngine.unlock();
      if (selection === 'timeout') {
        audioEngine.playTensionSting();
      } else {
        audioEngine.playSelectionClick();
      }
      setEngineState((prev) => applyChoice(story, prev, selection));
    },
    [shellState]
  );

  // Global hotkeys during active gameplay: Escape / P to pause, M to mute
  useEffect(() => {
    if (shellState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        audioEngine.stopTimerTension();
        setShellState('paused');
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, handleToggleMute]);

  if (shellState === 'title') {
    const startBg =
      story.assets.backgrounds[story.nodes[story.startNodeId].background];
    return (
      <TitleScreen
        title={story.title}
        subtitle={story.subtitle}
        backgroundAsset={startBg}
        discoveredEndings={discoveredEndings}
        totalEndings={Object.keys(story.endings).length}
        muted={muted}
        onToggleMute={handleToggleMute}
        onStart={handleStartScene}
      />
    );
  }

  if (shellState === 'gameover' && endingDetails) {
    return (
      <EndingScreen
        story={story}
        engineState={engineState}
        ending={endingDetails}
        discoveredEndings={discoveredEndings}
        onReplay={handleStartScene}
        onReturnTitle={handleReturnTitle}
      />
    );
  }

  const showDecision = Boolean(currentNode.decision && textComplete);

  return (
    <main className="w-full h-full">
      <StageViewport
        backgroundKey={currentNode.background}
        backgroundAsset={activeBackground}
        characterCue={currentNode.character}
        characterAsset={activeCharacterAsset}
        shakeNonce={shakeNonce}
        tensionLevel={engineState.tension}
      >
        {/* Top-Left Hidden Variable Consequence Notification */}
        <ConsequenceToast notification={engineState.lastNotification} />

        {/* Top-Right Compact Utility Controls: Mute [M] and Pause [P] */}
        <div className="pointer-events-auto absolute top-5 right-5 sm:top-7 sm:right-7 z-30 flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleMute();
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#090c11]/80 hover:bg-[#151c26]/90 border border-white/14 text-[#dcd7cd] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3a857] cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#9ea7b4]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#e3a857]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause scene"
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.stopTimerTension();
              setShellState('paused');
            }}
            className="w-10 h-10 flex items-center justify-center bg-[#090c11]/80 hover:bg-[#151c26]/90 border border-white/14 text-[#dcd7cd] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e3a857] cursor-pointer"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Timed 3-Choice Overlay (activates once dialogue beat finishes typing) */}
        {showDecision && currentNode.decision && (
          <ChoiceOverlay
            decision={currentNode.decision}
            paused={shellState === 'paused'}
            onSelectChoice={handleSelectChoice}
          />
        )}

        {/* Bottom-Screen Translucent Dialogue Bar */}
        <DialogueBar
          nodeId={currentNode.id}
          speaker={currentNode.speaker}
          text={currentNode.text}
          hasDecision={Boolean(currentNode.decision)}
          isEndingBeat={Boolean(currentNode.endingId)}
          paused={shellState === 'paused'}
          onAdvance={handleAdvanceDialogue}
          onTypewriterComplete={() => setTextComplete(true)}
          onSkipSound={() => audioEngine.playAdvanceTick()}
        />

        {/* Pause Modal */}
        {shellState === 'paused' && (
          <PauseModal
            muted={muted}
            onResume={() => setShellState('playing')}
            onRestart={handleStartScene}
            onQuitToTitle={handleReturnTitle}
            onToggleMute={handleToggleMute}
          />
        )}
      </StageViewport>
    </main>
  );
}
