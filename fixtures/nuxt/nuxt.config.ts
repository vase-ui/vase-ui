import { defineNuxtConfig } from 'nuxt/config';

export default defineNuxtConfig({
  compatibilityDate: '2026-11-12',
  devtools: { enabled: false },
  telemetry: false,
  modules: ['@vase-ui/vue/nuxt'],
  $env: {
    vapor: {
      vue: { vapor: true },
      nitro: { exportConditions: ['vapor'] },
      vite: {
        resolve: { conditions: ['vapor', 'module', 'browser', 'development|production'] },
        optimizeDeps: { exclude: ['@vase-ui/vue'] },
        ssr: { noExternal: ['@vase-ui/vue'] },
      },
    },
  },
  // With this key, Vue reports a class, style or attribute mismatch of a hydration in a production
  // build also.
  debug: { hydration: true },
});
