import vue from '@vitejs/plugin-vue';
import { defaultClientConditions, defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';
import { version } from 'vue';

export default defineConfig(({ mode }) => {
  const floor = mode === 'floor';
  const expected = floor ? '3.5.46' : '3.6.0-rc.19';
  if (version !== expected) throw new Error(`Expected Vue ${expected}, got ${version}.`);
  const conditions = mode === 'vapor' ? ['vapor'] : [];
  return {
    root: import.meta.dirname,
    plugins: [vue({ features: { vapor: !floor } })],
    define: { 'process.env.NODE_ENV': JSON.stringify('development') },
    resolve: { conditions: [...conditions, ...defaultClientConditions] },
    ssr: {
      noExternal: ['@vase-ui/vue'],
      resolve: { conditions: [...conditions, ...defaultServerConditions] },
    },
    build: {
      lib: {
        entry: floor ? 'floor.mjs' : 'vapor.mjs',
        formats: ['iife'],
        name: 'PublishedApp',
        fileName: () => 'client.js',
      },
    },
    test: { include: ['hydration.test.ts'] },
  };
});
