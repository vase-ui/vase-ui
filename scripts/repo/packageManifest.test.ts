import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readRepositoryFile, REPOSITORY_ROOT } from '../parity/repository.ts';
import { jobRunCommands } from './workflowJob.ts';

interface Manifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

const manifest: Manifest = JSON.parse(
  readRepositoryFile(REPOSITORY_ROOT, 'packages/vue/package.json'),
);
const vueRange = manifest.peerDependencies?.vue ?? '';
const floor = /^\^(\d+\.\d+\.\d+)(?= |$)/.exec(vueRange)?.[1];

test('only Vue is a required peer, and Nuxt and TypeScript are optional', () => {
  assert.deepEqual(
    Object.keys({ ...manifest.dependencies, ...manifest.optionalDependencies }).sort(),
    ['@floating-ui/utils', '@floating-ui/vue'],
  );
  assert.deepEqual(Object.keys(manifest.peerDependencies ?? {}).sort(), [
    'nuxt',
    'typescript',
    'vue',
  ]);
  assert.deepEqual(manifest.peerDependenciesMeta, {
    nuxt: { optional: true },
    typescript: { optional: true },
  });
});

test('the peer range of `vue` starts with the lowest version', () => {
  assert.ok(
    floor !== undefined,
    `The range "${vueRange}" must start with "^" and the lowest version, such as "^3.5.46 || ^3.6.0-0".`,
  );
});

test('the job `test-vue-floor` of CI installs the lowest version of the peer range', () => {
  const commands = jobRunCommands(
    readRepositoryFile(REPOSITORY_ROOT, '.github/workflows/ci.yml'),
    'test-vue-floor',
  );
  const installed = commands.flatMap((command) => / vue@(\S+)$/.exec(command)?.[1] ?? []);
  assert.deepEqual(installed, [floor]);
});

for (const file of ['docs/quick-start.md', 'docs/about.md']) {
  test(`${file} gives the lowest version of the peer range as the version that Vase UI needs`, () => {
    const page = readRepositoryFile(REPOSITORY_ROOT, file);
    const versions = [...page.matchAll(/Vue (\d+\.\d+\.\d+) or later/g)].map(
      ([, version]) => version,
    );
    assert.deepEqual(versions, [floor]);
  });
}

test('CONTRIBUTING.md names the lowest version of the peer range', () => {
  const guide = readRepositoryFile(REPOSITORY_ROOT, 'CONTRIBUTING.md');
  const version = /The lowest version of Vue that the package supports is (\d+\.\d+\.\d+)\./.exec(
    guide,
  )?.[1];
  assert.equal(version, floor);
});

test('each Playwright image of CI has the version of `playwright`', () => {
  const tags = ['ci.yml', 'benchmarks.yml'].flatMap((workflow) =>
    Array.from(
      readRepositoryFile(REPOSITORY_ROOT, `.github/workflows/${workflow}`).matchAll(
        /^ +image: mcr\.microsoft\.com\/playwright:(\S+)$/gm,
      ),
      (match) => match[1],
    ),
  );
  assert.ok(tags.length > 0);
  assert.deepEqual(
    tags,
    tags.map(() => `v${manifest.devDependencies?.playwright}-noble`),
  );
});
