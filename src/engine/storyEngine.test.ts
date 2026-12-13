import test from 'node:test';
import assert from 'node:assert/strict';
import { storyData } from '../storyData.js';
import type { StoryDefinition } from './storyTypes';
import {
  advanceDialogue,
  applyChoice,
  createInitialState,
  getCurrentNode,
  getEndingDetails,
  validateStoryData,
} from './storyEngine';

const story = storyData as StoryDefinition;

function playThrough(selections: Array<number | 'timeout'>) {
  let state = createInitialState(story);
  let choiceCursor = 0;
  let guard = 0;

  while (!state.reachedEndingId && guard < 100) {
    guard += 1;
    const node = getCurrentNode(story, state);
    if (node.decision) {
      assert.ok(
        choiceCursor < selections.length,
        `Ran out of scripted selections at decision "${node.decision.id}"`
      );
      state = applyChoice(story, state, selections[choiceCursor]);
      choiceCursor += 1;
    } else {
      state = advanceDialogue(story, state);
    }
  }

  assert.ok(guard < 100, 'Story playthrough exceeded safety guard (possible cycle)');
  return state;
}

test('storyData graph passes full structural validation with zero errors', () => {
  const errors = validateStoryData(story);
  assert.deepEqual(errors, []);
});

test('storyData includes at least 4 timed decisions each with a 4th timeout fallback', () => {
  const timedDecisions = Object.values(story.nodes).filter(
    (node) => node.decision && (node.decision.durationSeconds ?? 0) > 0
  );
  assert.ok(timedDecisions.length >= 4, `Expected >= 4 timed decisions, found ${timedDecisions.length}`);

  for (const node of timedDecisions) {
    assert.equal(node.decision?.choices.length, 3, `Decision ${node.decision?.id} should have 3 visible choices`);
    assert.ok(node.decision?.timeoutChoice, `Decision ${node.decision?.id} must define a 4th timeout fallback`);
  }
});

test('trust-building choices reach Trust Restored ending and emit memory notifications', () => {
  const finalState = playThrough([1, 0, 0, 0]);
  assert.equal(finalState.reachedEndingId, 'trust_restored');
  assert.equal(finalState.decisions.length, 4);
  assert.ok(finalState.trust >= 2);
  assert.equal(finalState.decisions[0].toast, 'Elena will remember that.');
  assert.equal(getEndingDetails(story, finalState)?.title, 'Trust Restored');
});

test('hostile choices escalate tension and reach Standoff & Betrayal ending', () => {
  const finalState = playThrough([0, 1, 2, 1]);
  assert.equal(finalState.reachedEndingId, 'standoff_betrayal');
  assert.equal(finalState.decisions.length, 4);
  assert.ok(finalState.tension >= 6);
  assert.equal(getEndingDetails(story, finalState)?.title, 'Standoff & Betrayal');
});

test('mixed cautious and suspicious choices reach Forced Escape ending', () => {
  const escapeState = playThrough([0, 0, 1, 0]);
  assert.equal(escapeState.reachedEndingId, 'forced_escape');
  assert.equal(getEndingDetails(story, escapeState)?.title, 'Forced Escape');
});

test('timer expiration triggers the hidden 4th hesitation fallback and updates state', () => {
  const finalState = playThrough(['timeout', 0, 0, 'timeout']);
  assert.equal(finalState.decisions[0].timedOut, true);
  assert.equal(finalState.decisions[0].choiceLabel, 'Stay silent / Hesitate');
  assert.equal(finalState.decisions[3].timedOut, true);
  assert.equal(finalState.reachedEndingId, 'forced_escape');
});
