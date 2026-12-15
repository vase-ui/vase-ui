import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { playwright } from '@vitest/browser-playwright';
import { configDefaults, defineConfig } from 'vitest/config';
import { postcssFollowSiteTheme } from '../../docs/.vitepress/postcssFollowSiteTheme.ts';
import { compileFixturesAsVapor } from './test/server/compileFixturesAsVapor.ts';
import { compilePartsAsVapor } from './test/server/compilePartsAsVapor.ts';
import { failuresFor, files } from './test/vaporParts/failures.ts';
import { appSupport, compileProbe, firstTestFile } from './test/server/appSupport.ts';
import { lockClipboard, unlockClipboard } from './test/server/clipboard.ts';
import { collectGarbage } from './test/server/collectGarbage.ts';
import { inspectBrowserFrame } from './test/server/inspectBrowserFrame.ts';
import { renderOnServer } from './test/server/renderOnServer.ts';
import { contextOptions, engineInstances } from './test/server/engineInstances.ts';

const browserOptions = {
  enabled: true as const,
  provider: playwright({ contextOptions }),
  headless: true,
  screenshotFailures: false,
  commands: {
    appSupport,
    compileProbe,
    firstTestFile,
    collectGarbage,
    inspectBrowserFrame,
    lockClipboard,
    renderOnServer,
    unlockClipboard,
  },
};
// Dialog has expected failures only in a Vapor app with virtual DOM parts.
const vaporPartsFiles = ['src/dialog/Dialog.hydration.test.ts'];
for (const [file, { fails }] of Object.entries(files)) {
  if (!Object.keys(fails).length || Object.keys(failuresFor(file, 'vapor-parts')).length) {
    vaporPartsFiles.push(file);
  }
  const path = resolve(import.meta.dirname, file);
  if (!existsSync(path) || !statSync(path).isFile()) {
    throw new Error(`expectedFailures.json lists a path that is not a file: ${file}`);
  }
}

export default defineConfig({
  plugins: [vue(), vueJsx(), tailwindcss()],
  // A demo in a test follows the class `dark`, as it does on the site.
  css: { postcss: { plugins: [postcssFollowSiteTheme()] } },
  define: {
    'process.env.NODE_ENV': JSON.stringify('test'),
  },
  resolve: {
    tsconfigPaths: true,
    // A demo is outside this package, so the `paths` of this package do not apply to it.
    // A test job has no `dist`.
    alias: [
      { find: /^@vase-ui\/vue\/([^/]+)$/, replacement: `${import.meta.dirname}/src/$1/index.ts` },
    ],
  },
  test: {
    server: {
      deps: {
        // The server render of a demo loads these libraries as external modules, and each takes the
        // Vue of the docs. A job that installs another Vue in this package then renders with two
        // copies of Vue, and a warning of the second copy does not reach the test. Vite resolves
        // the Vue of an inlined library to the one copy.
        inline: [/vee-validate/, /@tanstack\/(vue-form|vue-store)/, /vue-demi/],
      },
    },
    sequence: {
      hooks: 'list',
    },
    retry: 0,
    setupFiles: ['./test/setup.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          env: { TZ: 'UTC' },
          include: ['src/**/*.node.test.{ts,tsx}', 'test/**/*.node.test.{ts,tsx}'],
        },
      },
      {
        extends: true,
        test: {
          include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
          provide: { testApp: 'vdom', testParts: 'vdom', app: 'vdom' },
          exclude: [...configDefaults.exclude, '**/*.node.test.{ts,tsx}'],
          browser: {
            ...browserOptions,
            instances: [
              ...engineInstances(),
              // `render` mounts each test in a Vapor app. The project needs Vue 3.6, so `pnpm test`
              // leaves it out.
              // The helpers of `test/render.ts` mount a fixture in an app of its own mode. This
              // project compiles no fixture as Vapor, so it gives `app: 'vdom'`.
              // `vitest.vue-3.6.config.ts` runs those tests in Vapor apps.
              {
                browser: 'chromium',
                name: 'vapor',
                setupFiles: [resolve(import.meta.dirname, 'test/vaporParts/expectFailures.ts')],
                provide: { testApp: 'vapor', app: 'vdom' },
              },
            ],
          },
        },
      },
      // This project needs Vue 3.6. It runs alone because two browser projects cannot connect
      // in one run.
      {
        extends: true,
        plugins: [compileFixturesAsVapor(), compilePartsAsVapor()],
        test: {
          include: vaporPartsFiles,
          setupFiles: ['./test/vaporParts/expectFailures.ts'],
          provide: { testApp: 'vapor', testParts: 'vapor', app: 'vapor-interop' },
          browser: {
            ...browserOptions,
            instances: [{ browser: 'chromium', name: 'vapor-parts' }],
          },
        },
      },
    ],
  },
});
