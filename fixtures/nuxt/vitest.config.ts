import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: {
    environment: 'node',
    include: mode === 'vapor' ? ['published/vapor.test.ts'] : ['test/**/*.test.ts'],
    retry: 0,
    // The first request to the development server compiles the page.
    testTimeout: 15_000,
  },
}));
