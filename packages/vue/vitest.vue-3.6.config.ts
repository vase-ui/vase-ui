// Runs the browser tests with Vue 3.6 in the four setups of virtual DOM and Vapor. Run
// `pnpm install:vue-3.6` at the root of the repository first. Then run:
//   pnpm exec vitest run --config vitest.vue-3.6.config.ts
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type TestProjectInlineConfiguration } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { compileFixturesAsVapor } from './test/server/compileFixturesAsVapor.ts';
import { compilePartsAsVapor } from './test/server/compilePartsAsVapor.ts';
import { postcssFollowSiteTheme } from '../../docs/.vitepress/postcssFollowSiteTheme.ts';
import { demoDependencies } from './test/server/demoDependencies.ts';
import { browserOptions } from './test/server/browserOptions.ts';
import { engineInstances } from './test/server/engineInstances.ts';
import { browserFiles } from './test/server/browserFiles.ts';
import type { AppKind } from './test/render.ts';

/**
 * Gives the specs of each browser to the shards in turn, in the order of their files. Vitest puts
 * all projects of a file in one shard by a hash of its path, and a shard of slow files takes two
 * times as long as the mean. Firefox runs one file at a time, so each browser needs an even share.
 */
class RoundRobinSequencer extends BaseSequencer {
  override shard(specs: TestSpecification[]) {
    // Vitest calls `shard` only with the option `shard`.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const { index, count } = this.ctx.config.shard!;
    const key = (spec: TestSpecification) =>
      [spec.project.config.browser.name, spec.moduleId, spec.project.name].join('\n');
    const sorted = specs.toSorted((a, b) => (key(a) < key(b) ? -1 : 1));
    return Promise.resolve(sorted.filter((_, position) => position % count === index - 1));
  }
}

/**
 * The tests of the helpers that depend on the browser and not on the app. The projects of
 * `vitest.config.ts` run them. The tests of the setup, of the messages and of the hydration run
 * here also, because the app and the parts can change their result.
 */
const HELPER_TESTS = [
  'animation',
  'axe',
  'browserFrame',
  'checkFragmentChildren',
  'fireEvent',
  'flushMicrotasks',
  'pointer',
  'wait',
  'waitFor',
].map((name) => `test/${name}.test.{ts,tsx}`);

function setup(name: string, app: AppKind): TestProjectInlineConfiguration {
  const vaporParts = app === 'vapor' || app === 'vdom-interop';
  return {
    plugins: [
      app.startsWith('vapor') && compileFixturesAsVapor(),
      vaporParts && compilePartsAsVapor(),
      vue(),
      vueJsx(),
      tailwindcss(),
    ],
    css: { postcss: { plugins: [postcssFollowSiteTheme()] } },
    define: {
      'process.env.NODE_ENV': JSON.stringify('test'),
    },
    resolve: {
      tsconfigPaths: true,
      dedupe: ['vue'],
      alias: [
        { find: /^@vase-ui\/vue\/([^/]+)$/, replacement: `${import.meta.dirname}/src/$1/index.ts` },
      ],
    },
    // Vite finds `axe-core` during a run, and its reload stops the tests in that browser.
    optimizeDeps: { include: ['axe-core'] },
    test: {
      name,
      server: { deps: demoDependencies },
      ...browserFiles,
      exclude: [
        ...browserFiles.exclude,
        ...HELPER_TESTS,
        // This slow file tests functions with no import of Vue, so one of the setups runs it.
        ...(app === 'vdom' ? [] : ['src/number-field/text.test.ts']),
      ],
      sequence: { hooks: 'list' },
      retry: 0,
      setupFiles: ['./test/setup.ts'],
      provide: { app, testParts: vaporParts ? 'vapor' : 'vdom' },
      browser: {
        ...browserOptions,
        instances: engineInstances(name),
      },
    },
  };
}

export default defineConfig({
  test: {
    // The file cache of Vitest identifies a transformed module by the names of the plugins and not
    // by their options. With the cache, the server render of one project can get a fixture that
    // another project compiled in the other mode, and the hydration cases fail.
    fsModuleCache: false,
    sequence: { sequencer: RoundRobinSequencer },
    projects: [
      setup('vdom app, vdom parts', 'vdom'),
      setup('vapor app, vdom parts', 'vapor-interop'),
      setup('vapor app, vapor parts', 'vapor'),
      setup('vdom app, vapor parts', 'vdom-interop'),
    ],
  },
});
