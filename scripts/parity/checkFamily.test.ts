import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkFamily } from './checkFamily.ts';
import type { ExceptionRow, FamilyExtract } from './parityFiles.ts';
import { vaseFiles } from './paths.ts';

const COMMIT = 'a'.repeat(40);
const SOURCE = 'packages/utils/src/clamp.ts';
const TEST_FILE = 'packages/utils/src/clamp.test.tsx';
const TYPE_TEST = 'packages/utils/src/clamp.spec.ts';
const OTHER_TEST = 'packages/vue/src/common/other.test.ts';

function row(
  overrides: Partial<ExceptionRow> & Pick<ExceptionRow, 'upstream' | 'kind'>,
): ExceptionRow {
  return { reason: 'A reason.', ...overrides };
}

function run(lists: Partial<FamilyExtract>, exceptions: ExceptionRow[], ...paths: string[]) {
  const upstreamPaths = ['packages/utils/src/**'];
  return checkFamily(
    'sample',
    {
      upstreamPaths,
      matchedCommit: COMMIT,
      exceptions,
      surfaceAdditions: [],
      returnTypeDifferences: [],
      notApplicableCommits: [],
    },
    {
      commit: COMMIT,
      upstreamPaths,
      sources: [],
      testFiles: [],
      typeTests: [],
      surface: [],
      pages: [],
      ...lists,
    },
    vaseFiles(paths),
  );
}

for (const { list, noun, path, port } of [
  { list: 'sources', noun: 'source file', path: SOURCE, port: 'packages/vue/src/common/clamp.ts' },
  {
    list: 'testFiles',
    noun: 'test file',
    path: TEST_FILE,
    port: 'packages/vue/src/common/clamp.test.ts',
  },
  {
    list: 'typeTests',
    noun: 'type test',
    path: TYPE_TEST,
    port: 'packages/vue/src/common/clamp.spec.ts',
  },
] as const) {
  const extract = { [list]: [path] };
  const notApplicable = row({ upstream: path, kind: 'not-applicable' });

  test(`a ${noun} with a counterpart and no row is ported`, () => {
    const result = run(extract, [], port);
    assert.deepEqual(result.problems, []);
    assert.equal(result.summary[list].ported, 1);
  });

  test(`a ${noun} with neither a counterpart nor a row is a problem`, () => {
    assert.deepEqual(run(extract, []).problems, [
      `sample: uncovered ${noun} ${path}: Vase UI has no counterpart. Port the file, or add an exception row.`,
    ]);
  });

  test(`a ${noun} with a not-applicable row and no counterpart passes`, () => {
    const result = run(extract, [notApplicable]);
    assert.deepEqual(result.problems, []);
    assert.equal(result.summary[list]['not-applicable'], 1);
  });

  test(`a not-applicable row of a ${noun} with a counterpart is stale`, () => {
    assert.deepEqual(run(extract, [notApplicable], port).problems, [
      `sample: stale row exceptions[0] (${path}): Vase UI has the counterpart ${port}. Remove the row.`,
    ]);
  });
}

test('a source file with a .vue counterpart is ported', () => {
  assert.deepEqual(
    run({ sources: [SOURCE] }, [], 'packages/vue/src/common/clamp.vue').problems,
    [],
  );
});

test('a test file with a replaced row passes, with or without a counterpart', () => {
  const exceptions = [row({ upstream: TEST_FILE, kind: 'replaced', test: OTHER_TEST })];
  const replaced = run({ testFiles: [TEST_FILE] }, exceptions, OTHER_TEST);
  assert.deepEqual(replaced.problems, []);
  assert.equal(replaced.summary.testFiles.replaced, 1);
  const ported = run(
    { testFiles: [TEST_FILE] },
    exceptions,
    OTHER_TEST,
    'packages/vue/src/common/clamp.test.ts',
  );
  assert.deepEqual(ported.problems, []);
  assert.deepEqual(ported.summary.testFiles, {
    total: 1,
    ported: 1,
    replaced: 0,
    'not-applicable': 0,
  });
});

test('a row that names a file that the extract does not have is stale', () => {
  const upstream = 'packages/utils/src/none.test.ts';
  assert.deepEqual(run({}, [row({ upstream, kind: 'not-applicable' })]).problems, [
    `sample: stale row exceptions[0] (${upstream}): the extract has nothing that the row names. Remove the row, or run \`pnpm parity:extract --upstream <path> sample\` if the family paths changed.`,
  ]);
});

for (const { name, path } of [
  { name: 'does not exist', path: 'packages/vue/src/common/none.test.ts' },
  { name: 'is not a test', path: 'packages/vue/src/common/a.ts' },
]) {
  test(`a replaced row whose test file ${name} is a problem`, () => {
    for (const lists of [{ testFiles: [TEST_FILE] }, { typeTests: [TYPE_TEST] }]) {
      const [upstream] = Object.values(lists).flat();
      const exceptions = [row({ upstream, kind: 'replaced', test: path })];
      assert.deepEqual(run(lists, exceptions, 'packages/vue/src/common/a.ts').problems, [
        `sample: row exceptions[0] (${upstream}): the "test" file ${path} is not a test file under packages/vue/src or packages/vue/test. Correct the path.`,
      ]);
    }
  });
}
