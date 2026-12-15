import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: {
    environment: 'node',
    include: [
      'test/**/*.test.ts',
      ...(mode === 'vdom' || mode === 'vapor' ? ['published/tabs.test.ts'] : []),
    ],
    provide: { testParts: mode === 'vapor' ? 'vapor' : 'vdom' },
    retry: 0,
    // The first request to the development server compiles the page.
    testTimeout: 15_000,
  },
}));
