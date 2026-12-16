import { resolve } from 'node:path';
import { inject } from 'vitest';
import nuxtConfig from '../nuxt.config';

declare module 'vitest' {
  interface ProvidedContext {
    testParts: 'vdom' | 'vapor';
  }
}

export const parts = inject('testParts');

export const rootDir = resolve(import.meta.dirname, '..');

// Test-utils sets its own date and passes these options to the dev server.
export const config = {
  compatibilityDate: nuxtConfig.compatibilityDate,
  ...nuxtConfig.$env?.[parts],
};

// Use the CLI build so that the client and server both use the production compiler.
export const production = {
  rootDir,
  dev: false,
  build: false,
  nuxtConfig: { nitro: { output: { dir: resolve(rootDir, '.output') } } },
  env: { NODE_ENV: 'production' },
};
