import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defaultClientConditions, defaultServerConditions, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const demos = resolve(import.meta.dirname, '../../../docs/demos');
const icon = /^const (\w+): FunctionalComponent = /gm;

// Only the demos get a marker here. The parts must get it from the package.
function vaporDemos(): Plugin {
  return {
    name: 'vapor-demos',
    enforce: 'pre',
    transform(code, id) {
      if (!id.startsWith(`${demos}/`) || !id.endsWith('.vue')) return;
      const source = code.replace('<script setup', '<script setup vapor');
      const icons = [...source.matchAll(icon)].map(([, name]) => name);
      if (!icons.length) return source;
      const wrappers = icons.map((name) => `const ${name} = vaporIcon(${name}Source);`);
      return source
        .replace(icon, 'const $1Source: FunctionalComponent = ')
        .replace(
          '</script>',
          `import { vaporIcon } from '${import.meta.dirname}/vaporIcon.mjs';\n${wrappers.join('\n')}\n</script>`,
        );
    },
  };
}

export default defineConfig(({ mode }) => {
  if (
    !realpathSync(resolve(import.meta.dirname, '../node_modules/@vase-ui/vue')).includes(
      '/node_modules/',
    )
  ) {
    throw new Error('Install the tarball of @vase-ui/vue in the fixture first.');
  }
  const conditions = mode === 'vapor' ? ['vapor'] : [];
  return {
    root: import.meta.dirname,
    plugins: [
      vaporDemos(),
      vue({ isProduction: true, template: { compilerOptions: { comments: false } } }),
    ],
    define: { 'process.env.NODE_ENV': JSON.stringify('development') },
    resolve: {
      // Each demo must use the packages of the fixture, including the Vue of the app.
      dedupe: ['vue', '@vase-ui/vue'],
      conditions: [...conditions, ...defaultClientConditions],
    },
    optimizeDeps: { exclude: ['@vase-ui/vue'] },
    ssr: {
      noExternal: ['@vase-ui/vue'],
      resolve: { conditions: [...conditions, ...defaultServerConditions] },
    },
    build: {
      lib: {
        entry: 'heroesClient.mjs',
        formats: ['iife'],
        name: 'PublishedHeroes',
        fileName: () => 'heroes.js',
      },
    },
    test: { include: ['heroes.test.ts'] },
  };
});
