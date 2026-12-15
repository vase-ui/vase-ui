import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { installDriver } from './harness/driver.ts';
import type { Driver } from './harness/driver.ts';
import { reasonOf } from './runner.ts';

test('a page load failure names the load and omits the call log', () => {
  const error = new Error('page.goto: Timeout 30000ms exceeded.\nCall log:\n  - navigate');
  assert.equal(reasonOf(error), 'load: Timeout 30000ms exceeded.');
  assert.equal(reasonOf('page.goto: Error: Load failed'), 'load: Load failed');
});

test('a state check names the expected state before and after the step', async () => {
  let now = 0;
  const driver = runInNewContext(`(${String(installDriver)})(); window.benchmarkDriver`, {
    window: { startApp: () => undefined },
    document: {
      body: { getBoundingClientRect: () => ({}) },
      querySelectorAll: () => ({ length: 100 }),
    },
    performance: { now: () => now },
    requestAnimationFrame: queueMicrotask,
    setTimeout(run: () => void) {
      now += 5001;
      run();
    },
  }) as Driver;

  const mount = (count: number) =>
    driver
      .measure({ kind: 'start' }, { kind: 'instances', count })
      .catch((error: unknown) => reasonOf(new Error(`page.evaluate: ${String(error)}`)));
  assert.equal(await mount(100), 'state: "instances 100" holds before the step.');
  assert.equal(await mount(101), 'state: No "instances 101" after 5000 ms.');
});

test('a library error about a state keeps its own reason', () => {
  const error = 'page.evaluate: Error: The "disabled" state is invalid.';
  assert.equal(reasonOf(error), 'The "disabled" state is invalid.');
});
