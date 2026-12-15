import { inject } from 'vitest';
import * as Vue from 'vue';
import type { App, Component, Plugin } from 'vue';
import VaporRoot from './VaporRoot.vue';

declare module 'vitest' {
  export interface ProvidedContext {
    /** The kind of app that `createTestApp` makes. */
    testApp: 'vdom' | 'vapor';
    /** The component mode of the parts. */
    testParts: 'vdom' | 'vapor';
  }
}

// The package develops on Vue 3.5, which has no Vapor exports. A named import of them is a type
// error there, and the module then does not link. The namespace object gives `undefined`.
const vapor = Vue as typeof Vue &
  Partial<{
    createVaporApp: (root: Component, props?: Record<string, unknown>) => App;
    vaporInteropPlugin: Plugin;
  }>;

/** Whether the tests of this project run in a Vapor app. */
export const isVaporApp = inject('testApp') === 'vapor';

const vaporVersionMessage = `The projects \`vapor\` and \`vapor-parts\` need Vue 3.6. The installed Vue is ${Vue.version}. Run \`pnpm install:vue-3.6\` first.`;

/**
 * Makes a test app. Omit `mode` to use the test app mode of the project.
 * A Vapor app uses `vaporInteropPlugin` and a Vapor root component that renders `root`.
 */
export function createTestApp(root: Component, mode = inject('testApp')): App {
  if (mode === 'vdom') {
    return Vue.createApp(root);
  }
  const { createVaporApp, vaporInteropPlugin } = vapor;
  if (!createVaporApp || !vaporInteropPlugin) {
    throw new Error(vaporVersionMessage);
  }
  // Vapor calls a root prop that is a function to get its value. Without the getter, Vapor calls
  // a function component in place of the value.
  const app = createVaporApp(VaporRoot, { content: () => root });
  app.use(vaporInteropPlugin);
  return app;
}

/**
 * Installs the interop plugin for Vapor parts and returns the app.
 * Omit `parts` to use the part mode of the project.
 * A virtual DOM app needs that plugin to render a Vapor part.
 * Call this function on each app that a test or a helper makes without `createTestApp`.
 */
export function installPartsInterop(app: App, parts = inject('testParts')): App {
  if (parts === 'vapor') {
    if (!vapor.vaporInteropPlugin) {
      throw new Error(vaporVersionMessage);
    }
    app.use(vapor.vaporInteropPlugin);
  }
  return app;
}
