import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FamilyFile } from '../parity/parityFiles.ts';
import type { FamilyFiles } from '../parity/repository.ts';
import { countComponents, isComponentFamily } from './components.ts';

const BUTTON_PATHS = [
  'packages/react/src/button/**',
  'docs/src/app/(docs)/react/components/button/**',
];

function makeFamily(upstreamPaths: string[]): FamilyFile {
  return {
    upstreamPaths,
    matchedCommit: 'a'.repeat(40),
    exceptions: [],
    surfaceAdditions: [],
    returnTypeDifferences: [],
    notApplicableCommits: [],
  };
}

function makeFiles(name: string, family?: FamilyFile): FamilyFiles {
  return { name, family, hasFamilyFile: family !== undefined, hasExtract: true };
}

test('a family with the docs folder of a component is a component', () => {
  assert.equal(isComponentFamily(makeFamily(BUTTON_PATHS), ['button']), true);
});

for (const { name, paths } of [
  { name: 'a family with source paths only', paths: ['packages/utils/src/**'] },
  {
    name: 'a family with a utility docs path',
    paths: ['docs/src/app/(docs)/react/utils/csp-provider/**'],
  },
  {
    name: 'a family with a docs folder that is not a component',
    paths: ['packages/react/src/radio/**', 'docs/src/app/(docs)/react/components/radio/**'],
  },
]) {
  test(`${name} is not a component`, () => {
    assert.equal(isComponentFamily(makeFamily(paths), ['button', 'radio-group']), false);
  });
}

test('the count holds the components that a family ports, and the list gives the total and the names with no family', () => {
  assert.deepEqual(
    countComponents(
      [
        makeFiles('button', makeFamily(BUTTON_PATHS)),
        makeFiles('dialog', makeFamily(['docs/src/app/(docs)/react/components/dialog/**'])),
        makeFiles('merge-props', makeFamily(['packages/react/src/merge-props/**'])),
        makeFiles('radio', makeFamily(['docs/src/app/(docs)/react/components/radio/**'])),
        makeFiles('broken'),
      ],
      ['accordion', 'button', 'dialog', 'tabs'],
    ),
    { done: 2, total: 4, notStarted: ['accordion', 'tabs'] },
  );
});

test('a family is the component of the folder in its docs path, and not the component of its name', () => {
  const family = makeFiles(
    'toggle-button',
    makeFamily(['docs/src/app/(docs)/react/components/toggle/**']),
  );
  assert.deepEqual(countComponents([family], ['toggle', 'toggle-button']).notStarted, [
    'toggle-button',
  ]);
});
