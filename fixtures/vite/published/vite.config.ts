import vue from '@vitejs/plugin-vue';
import { defaultClientConditions, defaultServerConditions, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { version } from 'vue';

// Toggle must get its Vapor marker from the package.
function vaporHost(): Plugin {
  return {
    name: 'vapor-host',
    enforce: 'pre',
    transform(code, id) {
      if (id !== `${import.meta.dirname}/App.vue` && id !== `${import.meta.dirname}/MyToggle.vue`)
        return;
      return code.replace('<script setup', '<script setup vapor');
    },
  };
}

export default defineConfig(({ mode }) => {
  const floor = mode === 'floor';
  const expected = floor ? '3.5.46' : '3.6.0-rc.21';
  if (version !== expected) throw new Error(`Expected Vue ${expected}, got ${version}.`);
  const conditions = mode === 'vapor' ? ['vapor'] : [];
  return {
    root: import.meta.dirname,
    plugins: [!floor && vaporHost(), vue()],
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
