export type CharacterExpression = 'neutral' | 'panicked' | 'angry';
export type CharacterPosition = 'left' | 'center' | 'right';
export type ToastTone = 'trust' | 'tension' | 'neutral';
export type EndingId = 'trust_restored' | 'standoff_betrayal' | 'forced_escape';

export interface BranchCondition {
  trustMin?: number;
  trustMax?: number;
  tensionMin?: number;
  tensionMax?: number;
}

export interface BranchRule {
  when?: BranchCondition;
  next: string;
}

export interface ChoiceEffect {
  trust?: number;
  tension?: number;
}

export interface StoryChoice {
  id: string;
  label: string;
  summary: string;
  effects?: ChoiceEffect;
  toast?: string;
  toastTone?: ToastTone;
  next?: string;
  branches?: BranchRule[];
}

export interface StoryDecision {
  id: string;
  title: string;
  durationSeconds?: number;
  choices: StoryChoice[];
  timeoutChoice?: StoryChoice;
}

export interface CharacterCue {
  id: string;
  expression: CharacterExpression;
  position?: CharacterPosition;
}

export interface StoryNode {
  id: string;
  background: string;
  character: CharacterCue | null;
  speaker: string;
  text: string;
  screenShake?: boolean;
  next?: string;
  branches?: BranchRule[];
  decision?: StoryDecision;
  endingId?: EndingId;
}

export interface BackgroundAsset {
  label: string;
  customPath: string;
  fallbackSrc: string;
  motion?: 'zoom' | 'drift';
  strobeOverlay?: boolean;
  gradientFallback: string;
}

export interface ExpressionAsset {
  customPath: string;
  fallbackSrc: string;
  accentColor: string;
  moodLabel: string;
}

export interface CharacterAsset {
  name: string;
  role: string;
  expressions: Record<CharacterExpression, ExpressionAsset>;
}

export interface FlowchartStep {
  decisionId: string;
  stepLabel: string;
  title: string;
  prompt: string;
}

export interface StoryEnding {
  id: EndingId;
  title: string;
  subtitle: string;
  tone: ToastTone;
  epilogue: string;
}

export interface StoryDefinition {
  id: string;
  title: string;
  subtitle: string;
  startNodeId: string;
  initialState: {
    trust: number;
    tension: number;
  };
  stateBounds: {
    trust: { min: number; max: number };
    tension: { min: number; max: number };
  };
  assets: {
    backgrounds: Record<string, BackgroundAsset>;
    characters: Record<string, CharacterAsset>;
  };
  flowchartSpine: FlowchartStep[];
  endings: Record<EndingId, StoryEnding>;
  nodes: Record<string, StoryNode>;
}

export interface RecordedDecision {
  decisionId: string;
  decisionTitle: string;
  choiceId: string;
  choiceLabel: string;
  summary: string;
  timedOut: boolean;
  trustDelta: number;
  tensionDelta: number;
  toast?: string;
  toastTone?: ToastTone;
}

export interface ConsequenceNotification {
  id: number;
  text: string;
  tone: ToastTone;
}

export interface EngineState {
  currentNodeId: string;
  trust: number;
  tension: number;
  visitedNodeIds: string[];
  decisions: RecordedDecision[];
  reachedEndingId: EndingId | null;
  lastNotification: ConsequenceNotification | null;
  notificationCounter: number;
}
