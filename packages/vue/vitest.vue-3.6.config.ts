// Runs the browser tests of the `.test.ts` files of `src` and `test/measurements`, and of
// `test/as.test.ts`, with Vue 3.6, in the setups of virtual DOM and Vapor. Run
// `pnpm install:vue-3.6` at the root of the repository first. Then run:
//   pnpm exec vitest run --config vitest.vue-3.6.config.ts
import vue from '@vitejs/plugin-vue';
import { playwright } from '@vitest/browser-playwright';
import { configDefaults, defineConfig, type TestProjectInlineConfiguration } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import { appSupport, compileProbe } from './test/server/appSupport.ts';
import { lockClipboard, unlockClipboard } from './test/server/clipboard.ts';
import { compileFixturesAsVapor } from './test/server/compileFixturesAsVapor.ts';
import { compilePartsAsVapor } from './test/server/compilePartsAsVapor.ts';
import { collectGarbage } from './test/server/collectGarbage.ts';
import { contextOptions, engineInstances } from './test/server/engineInstances.ts';
import { renderOnServer } from './test/server/renderOnServer.ts';
import { failuresFor, files } from './test/vaporParts/failures.ts';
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

function setup(mode: string, name: string, app: AppKind): TestProjectInlineConfiguration {
  return {
    plugins: [
      app.startsWith('vapor') && compileFixturesAsVapor(),
      (app === 'vapor' || app === 'vdom-interop') && compilePartsAsVapor(),
      vue(),
    ],
    define: {
      'process.env.NODE_ENV': JSON.stringify('test'),
    },
    resolve: { tsconfigPaths: true },
    // Vite finds `axe-core` during a run, and its reload stops the tests in that browser.
    optimizeDeps: { include: ['axe-core'] },
    test: {
      name,
      include:
        mode === 'vue-minor'
          ? [
              ...Object.keys(files).filter((file) => Object.keys(failuresFor(file, name)).length),
              'src/**/*.suspense.test.ts',
              'src/button/Button.hydration.test.ts',
              'src/common/hydration.test.ts',
              'src/common/styles.target.test.ts',
              'src/dialog/Dialog.hydration.test.ts',
              'src/dialog/Dialog.parts.test.ts',
              'src/dialog/Dialog.test.ts',
              'src/menu/Menu.renders.test.ts',
              'src/navigation-menu/NavigationMenu.test.ts',
              'src/popup/portal.test.ts',
              'src/popup/viewport.test.ts',
              'src/resizable/Resizable.hydration.test.ts',
              'src/select/Select.test.ts',
              'src/tabs/Tabs.hydration.test.ts',
              'test/as.test.ts',
              'test/measurements/as.test.ts',
              'test/measurements/combobox.test.ts',
              'test/measurements/dialog.test.ts',
              'test/measurements/locale-provider.test.ts',
              'test/measurements/popup.test.ts',
              'test/measurements/probes.test.ts',
              'test/measurements/scroll-area.test.ts',
              'test/measurements/select.test.ts',
              'test/measurements/toast.test.ts',
            ]
          : ['src/**/*.test.ts', 'test/measurements/*.test.ts', 'test/as.test.ts'],
      exclude: [...configDefaults.exclude, '**/*.node.test.{ts,tsx}'],
      retry: 0,
      setupFiles: ['./test/setup.ts', './test/vaporParts/expectFailures.ts'],
      provide: { app, testApp: 'vdom', testParts: 'vdom' },
      browser: {
        enabled: true,
        provider: playwright({ contextOptions }),
        headless: true,
        screenshotFailures: false,
        commands: {
          appSupport,
          compileProbe,
          collectGarbage,
          lockClipboard,
          renderOnServer,
          unlockClipboard,
        },
        instances: engineInstances(name),
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  test: {
    // The file cache of Vitest identifies a transformed module by the names of the plugins and not
    // by their options. With the cache, the server render of one project can get a fixture that
    // another project compiled in the other mode, and the hydration cases fail.
    fsModuleCache: false,
    sequence: { sequencer: RoundRobinSequencer },
    projects: [
      setup(mode, 'vdom app, vdom parts', 'vdom'),
      setup(mode, 'vapor app, vdom parts', 'vapor-interop'),
      setup(mode, 'vapor app, vapor parts', 'vapor'),
      setup(mode, 'vdom app, vapor parts', 'vdom-interop'),
    ],
  },
}));
