import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reasonOf } from './runner.ts';

test('a page load timeout names the load and omits the call log', () => {
  const error = new Error('page.goto: Timeout 30000ms exceeded.\nCall log:\n  - navigate');
  assert.equal(reasonOf(error), 'load: Timeout 30000ms exceeded.');
});

test('a state timeout names the state and keeps the expected count', () => {
  const error = new Error('page.evaluate: Error: No "instances 101" state 5000 ms after the step.');
  assert.equal(reasonOf(error), 'state: No "instances 101" state 5000 ms after the step.');
});

test('a state that holds before the step also fails the state check', () => {
  const error = 'page.evaluate: Error: The "open" state holds before the step.';
  assert.equal(reasonOf(error), 'state: The "open" state holds before the step.');
});

test('an error in the page keeps its own reason', () => {
  const error = 'page.evaluate: Error: The page has no trigger.';
  assert.equal(reasonOf(error), 'The page has no trigger.');
});
