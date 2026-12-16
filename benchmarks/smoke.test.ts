import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TimeResults } from './results.ts';
import { TIME_METRICS } from './scenarios.ts';
import { missingVaporMetrics } from './smoke.ts';

test('the Vapor smoke check rejects a run with no libraries', () => {
  const metrics = Object.fromEntries(TIME_METRICS.map((metric) => [metric, {}]));
  assert.deepEqual(missingVaporMetrics(metrics), TIME_METRICS);
});

test('Vapor hydration needs a sample or a failure for the comparison', () => {
  const metrics: TimeResults['metrics'] = Object.fromEntries(
    TIME_METRICS.map((metric) => [metric, { 'vase-ui': [1] }]),
  );
  const hydration = 'AllComponents.hydrate';
  assert.deepEqual(missingVaporMetrics(metrics), []);
  delete metrics[hydration];
  assert.deepEqual(missingVaporMetrics(metrics), [hydration]);
  metrics[hydration] = { 'vase-ui': [] };
  assert.deepEqual(missingVaporMetrics(metrics), [hydration]);
  metrics[hydration] = { 'vase-ui': { failed: 'Server error' } };
  assert.deepEqual(missingVaporMetrics(metrics), []);
});
