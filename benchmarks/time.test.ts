import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errors } from 'playwright';
import { runVisit } from './time.ts';

const vaseUi = { name: 'vase-ui' };
const arkUi = { name: 'ark-ui' };
const measures = { mount: 1 };

/** Runs a round of a visit of two libraries, in which the sample of Ark UI can throw. */
function round(timedOut: Set<string>, error?: Error) {
  return runVisit(
    [vaseUi, arkUi],
    (item) => (item === arkUi && error ? Promise.reject(error) : Promise.resolve(measures)),
    timedOut,
  );
}

const loadTimeout = new errors.TimeoutError('page.goto: Timeout 30000ms exceeded.');
const reason = 'load: Timeout 30000ms exceeded.';

test('a page load that runs out drops the round, and the second one fails the case', async (t) => {
  const log = t.mock.method(console, 'log', () => undefined);
  const timedOut = new Set<string>();
  const both = {
    measured: [
      [vaseUi, measures],
      [arkUi, measures],
    ],
    failed: [],
  };

  assert.deepEqual(await round(timedOut, loadTimeout), { measured: [], failed: [] });
  assert.deepEqual(await round(timedOut), both);
  assert.deepEqual(await round(timedOut, loadTimeout), {
    measured: [[vaseUi, measures]],
    failed: [[arkUi, reason]],
  });
  assert.deepEqual(
    log.mock.calls.map((call) => call.arguments),
    [[`ark-ui: ${reason} This round of the visit does not count.`], [`ark-ui: ${reason}`]],
  );
});

test('another error fails its case at once, and the round counts for the others', async (t) => {
  t.mock.method(console, 'log', () => undefined);
  assert.deepEqual(await round(new Set(), new Error('page.goto: Load failed')), {
    measured: [[vaseUi, measures]],
    failed: [[arkUi, 'load: Load failed']],
  });
});
