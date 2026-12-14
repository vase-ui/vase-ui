import { Checkbox } from '@vase-ui/vue/checkbox';
import { expect, it, TestRunner } from 'vitest';
import type { RunnerTestCase } from 'vitest';
import { createCommentVNode, Fragment, h } from 'vue';
import { isVaporParts } from '#test-utils';
import { causes, files } from './failures';

let collectionError: unknown;
try {
  h(Fragment, [undefined]);
} catch (error) {
  collectionError = error;
}

it.runIf(isVaporParts)('rejects an empty Fragment child during test collection', () => {
  expect(collectionError).toMatchObject({
    message: expect.stringContaining('A Fragment has an empty child'),
  });
});

it('compiles a part as a Vapor component only in the project of the Vapor parts', () => {
  expect((Checkbox as { __vapor?: boolean }).__vapor === true).toBe(isVaporParts);
});

it.runIf(isVaporParts).each([
  { name: 'null', child: null },
  { name: 'undefined', child: undefined },
  { name: 'false', child: false },
  { name: 'true', child: true },
])('rejects a Fragment with $name as a child', ({ child }) => {
  expect(() => h(Fragment, [h('span'), child])).toThrow('A Fragment has an empty child');
});

it.runIf(isVaporParts)(
  'reports an empty Fragment child even in a case with an expected failure',
  () => {
    const task = TestRunner.getCurrentTest<RunnerTestCase>();
    task.fails = true;
    try {
      expect(() => h(Fragment, [null])).toThrow('A Fragment has an empty child');
      expect(task.fails).toBe(false);
    } finally {
      task.fails = false;
    }
  },
);

it('accepts a comment vnode for an empty branch of a Fragment', () => {
  const children = [h('span'), createCommentVNode()];
  expect(h(Fragment, children).children).toEqual(children);
});

it('each expected failure names a cause of the list', () => {
  for (const [file, { fails }] of Object.entries(files)) {
    for (const [name, setups] of Object.entries(fails)) {
      for (const cause of Object.values(setups)) {
        expect(Object.hasOwn(causes, cause), `${file} > ${name}`).toBe(true);
      }
    }
  }
});

it('each cause of the list has an expected failure', () => {
  const usedCauses = new Set(
    Object.values(files).flatMap(({ fails }) => Object.values(fails).flatMap(Object.values)),
  );
  expect([...usedCauses].sort()).toEqual(Object.keys(causes).sort());
});

it('each cause has a summary and a Vue issue, pull request or commit link', () => {
  for (const cause of Object.values(causes)) {
    expect(cause.summary.trim().length).toBeGreaterThan(0);
    const link = new URL(cause.link);
    expect(link.protocol).toBe('https:');
    expect(link.hostname).toBe('github.com');
    expect(link.pathname).toMatch(/^\/vuejs\/core\/(?:(?:issues|pull)\/\d+|commit\/[a-f0-9]{40})$/);
  }
});
