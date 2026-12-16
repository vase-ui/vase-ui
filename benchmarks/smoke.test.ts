import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BehaviorCase, TimeResults } from './results.ts';
import { TIME_METRICS } from './scenarios.ts';
import { compareBehavior, compareTime } from './smoke.ts';

function timings() {
  function run() {
    const metrics: TimeResults['metrics'] = Object.fromEntries(
      TIME_METRICS.map((metric) => [metric, { 'vase-ui': [1] }]),
    );
    return { metrics };
  }
  return { vdom: run(), 'vdom-3.6': run(), 'vapor-interop': run(), vapor: run() };
}

test('the smoke check accepts a missing Vapor baseline but rejects an empty current run', () => {
  const { vapor, ...recorded } = timings();
  assert.equal(compareTime(recorded, timings()).failed, false);
  assert.equal(compareTime(recorded, recorded).failed, true);
  vapor.metrics = Object.fromEntries(TIME_METRICS.map((metric) => [metric, {}]));
  const empty = compareTime(recorded, { ...recorded, vapor });
  assert.equal(empty.failed, true);
  assert.match(empty.summary, /Accordion.mount/);
  assert.match(empty.summary, /AllComponents.hydrate/);
});

test('each Vapor metric needs a sample or a failure in the current run', () => {
  const current = timings();
  const hydration = 'AllComponents.hydrate';
  delete current.vapor.metrics[hydration];
  assert.equal(compareTime(timings(), current).failed, true);
  current.vapor.metrics[hydration] = { 'vase-ui': [] };
  assert.equal(compareTime(timings(), current).failed, true);
});

test('the summary lists both absent Vapor metrics and failed scenarios', () => {
  const current = timings();
  current.vapor.metrics['Accordion.mount'] = {};
  current.vapor.metrics['Accordion.heap'] = {};
  current.vapor.metrics['AllComponents.hydrate'] = { 'vase-ui': { failed: 'Server error' } };
  const result = compareTime(timings(), current);
  assert.equal(result.failed, true);
  assert.match(result.summary, /Accordion\.mount/);
  assert.match(result.summary, /Accordion\.heap/);
  assert.match(result.summary, /AllComponents\.hydrate, vase-ui: Server error/);
});

test('a failed hydration appears without a baseline and fails only the required comparisons', () => {
  for (const setup of ['vdom', 'vdom-3.6', 'vapor-interop', 'vapor'] as const) {
    const current = timings();
    current[setup].metrics['AllComponents.hydrate'] = { 'vase-ui': { failed: 'Server error' } };
    const result = compareTime(undefined, current);
    assert.equal(result.failed, setup !== 'vapor-interop');
    assert.match(result.summary, /AllComponents.hydrate, vase-ui: Server error/);
    assert.equal(compareTime(current, current).failed, false);
  }
});

test('in the Vapor app, a new failure of another library goes to the summary only', () => {
  const current = timings();
  current.vapor.metrics['AllComponents.hydrate'] = {
    'vase-ui': [1],
    'reka-ui': { failed: 'The server render failed' },
  };
  const result = compareTime(timings(), current);
  assert.equal(result.failed, false);
  assert.match(result.summary, /AllComponents.hydrate, reka-ui: The server render failed/);
});

test('a change of behavior verdict goes to the summary and a change of error fails the job', () => {
  const item: BehaviorCase = { case: 'Dialog', valid: 1, passes: 1, measure: 'open' };
  const current = { runs: 1, checks: { popup: { 'vase-ui': [item] } } };
  const recorded = structuredClone(current);
  item.passes = 0;
  const verdict = compareBehavior(recorded, current);
  assert.equal(verdict.failed, false);
  assert.match(verdict.summary, /popup \(Dialog\), vase-ui: fail/);
  item.error = 'Page error';
  const error = compareBehavior(recorded, current);
  assert.equal(error.failed, true);
  assert.match(error.summary, /popup \(Dialog\), vase-ui: Page error/);
});
