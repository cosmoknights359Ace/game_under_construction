import type {
  BranchCondition,
  BranchRule,
  EngineState,
  StoryChoice,
  StoryDefinition,
  StoryEnding,
  StoryNode,
} from './storyTypes';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createInitialState(story: StoryDefinition): EngineState {
  return {
    currentNodeId: story.startNodeId,
    trust: story.initialState.trust,
    tension: story.initialState.tension,
    visitedNodeIds: [story.startNodeId],
    decisions: [],
    reachedEndingId: null,
    lastNotification: null,
    notificationCounter: 0,
  };
}

export function getCurrentNode(story: StoryDefinition, state: EngineState): StoryNode {
  const node = story.nodes[state.currentNodeId];
  if (!node) {
    throw new Error(`Story node "${state.currentNodeId}" not found in story "${story.id}".`);
  }
  return node;
}

export function matchesCondition(
  condition: BranchCondition | undefined,
  trust: number,
  tension: number
): boolean {
  if (!condition) return true;
  if (condition.trustMin !== undefined && trust < condition.trustMin) return false;
  if (condition.trustMax !== undefined && trust > condition.trustMax) return false;
  if (condition.tensionMin !== undefined && tension < condition.tensionMin) return false;
  if (condition.tensionMax !== undefined && tension > condition.tensionMax) return false;
  return true;
}

export function resolveNextNodeId(
  source: { next?: string; branches?: BranchRule[] },
  trust: number,
  tension: number
): string | null {
  if (source.branches && source.branches.length > 0) {
    for (const rule of source.branches) {
      if (matchesCondition(rule.when, trust, tension)) {
        return rule.next;
      }
    }
  }
  return source.next ?? null;
}

/**
 * Advances a linear or conditionally-branching dialogue node (one without an active decision).
 * If the current node carries `endingId`, transitions the engine into its reached ending state.
 */
export function advanceDialogue(story: StoryDefinition, state: EngineState): EngineState {
  if (state.reachedEndingId) return state;

  const currentNode = getCurrentNode(story, state);

  // Decision nodes require `applyChoice` instead of plain dialogue advance.
  if (currentNode.decision) {
    return state;
  }

  if (currentNode.endingId) {
    return {
      ...state,
      reachedEndingId: currentNode.endingId,
    };
  }

  const nextId = resolveNextNodeId(currentNode, state.trust, state.tension);
  if (!nextId) {
    return state;
  }

  return {
    ...state,
    currentNodeId: nextId,
    visitedNodeIds: [...state.visitedNodeIds, nextId],
  };
}

/**
 * Applies either a player choice (by 0-based index) or the hidden 4th `'timeout'` fallback
 * when a timed decision expires. Updates hidden trust/tension, logs the choice for the
 * End Screen flowchart, emits a top-left consequence notification, and jumps to the next node.
 */
export function applyChoice(
  story: StoryDefinition,
  state: EngineState,
  selection: number | 'timeout'
): EngineState {
  if (state.reachedEndingId) return state;

  const currentNode = getCurrentNode(story, state);
  const decision = currentNode.decision;
  if (!decision) {
    return state;
  }

  const timedOut = selection === 'timeout';
  const chosen: StoryChoice | undefined = timedOut
    ? decision.timeoutChoice ?? decision.choices[decision.choices.length - 1]
    : decision.choices[selection];

  if (!chosen) {
    throw new Error(
      `Choice "${String(selection)}" is invalid for decision "${decision.id}".`
    );
  }

  const trustDelta = chosen.effects?.trust ?? 0;
  const tensionDelta = chosen.effects?.tension ?? 0;

  const nextTrust = clamp(
    state.trust + trustDelta,
    story.stateBounds.trust.min,
    story.stateBounds.trust.max
  );
  const nextTension = clamp(
    state.tension + tensionDelta,
    story.stateBounds.tension.min,
    story.stateBounds.tension.max
  );

  const nextId = resolveNextNodeId(chosen, nextTrust, nextTension);
  if (!nextId) {
    throw new Error(
      `Choice "${chosen.id}" in decision "${decision.id}" did not resolve to a next node.`
    );
  }

  const nextCounter = chosen.toast ? state.notificationCounter + 1 : state.notificationCounter;

  return {
    ...state,
    currentNodeId: nextId,
    trust: nextTrust,
    tension: nextTension,
    visitedNodeIds: [...state.visitedNodeIds, nextId],
    decisions: [
      ...state.decisions,
      {
        decisionId: decision.id,
        decisionTitle: decision.title,
        choiceId: chosen.id,
        choiceLabel: chosen.label,
        summary: chosen.summary,
        timedOut,
        trustDelta,
        tensionDelta,
        toast: chosen.toast,
        toastTone: chosen.toastTone ?? 'neutral',
      },
    ],
    lastNotification: chosen.toast
      ? {
          id: nextCounter,
          text: chosen.toast,
          tone: chosen.toastTone ?? 'neutral',
        }
      : state.lastNotification,
    notificationCounter: nextCounter,
  };
}

export function getEndingDetails(
  story: StoryDefinition,
  state: EngineState
): StoryEnding | null {
  if (!state.reachedEndingId) return null;
  return story.endings[state.reachedEndingId] ?? null;
}

/**
 * Validates story graph integrity: ensures startNodeId exists, all transitions
 * point to valid nodes, all backgrounds/characters exist, and all endings exist.
 */
export function validateStoryData(story: StoryDefinition): string[] {
  const errors: string[] = [];

  if (!story.nodes[story.startNodeId]) {
    errors.push(`Missing startNodeId "${story.startNodeId}".`);
  }

  for (const [key, node] of Object.entries(story.nodes)) {
    if (node.id !== key) {
      errors.push(`Node key "${key}" does not match node.id "${node.id}".`);
    }
    if (!story.assets.backgrounds[node.background]) {
      errors.push(`Node "${node.id}" references unknown background "${node.background}".`);
    }
    if (node.character) {
      const charAsset = story.assets.characters[node.character.id];
      if (!charAsset) {
        errors.push(`Node "${node.id}" references unknown character "${node.character.id}".`);
      } else if (!charAsset.expressions[node.character.expression]) {
        errors.push(
          `Node "${node.id}" references unknown expression "${node.character.expression}" for "${node.character.id}".`
        );
      }
    }
    if (node.next && !story.nodes[node.next]) {
      errors.push(`Node "${node.id}" points to missing next node "${node.next}".`);
    }
    if (node.branches) {
      for (const b of node.branches) {
        if (!story.nodes[b.next]) {
          errors.push(`Node "${node.id}" branch points to missing node "${b.next}".`);
        }
      }
    }
    if (node.decision) {
      if (node.decision.choices.length === 0) {
        errors.push(`Decision "${node.decision.id}" has no choices.`);
      }
      const allChoices = [
        ...node.decision.choices,
        ...(node.decision.timeoutChoice ? [node.decision.timeoutChoice] : []),
      ];
      for (const c of allChoices) {
        if (c.next && !story.nodes[c.next]) {
          errors.push(`Choice "${c.id}" points to missing next node "${c.next}".`);
        }
        if (c.branches) {
          for (const b of c.branches) {
            if (!story.nodes[b.next]) {
              errors.push(`Choice "${c.id}" branch points to missing node "${b.next}".`);
            }
          }
        }
        if (!c.next && (!c.branches || c.branches.length === 0)) {
          errors.push(`Choice "${c.id}" has neither next nor branches.`);
        }
      }
    }
    if (node.endingId && !story.endings[node.endingId]) {
      errors.push(`Node "${node.id}" references unknown endingId "${node.endingId}".`);
    }
  }

  return errors;
}
