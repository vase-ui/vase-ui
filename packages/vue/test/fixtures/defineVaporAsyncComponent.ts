import * as vue from 'vue';

// Only the Vue 3.6 projects load async Vapor components.
const { defineVaporAsyncComponent, useInstanceInfo } = vue as unknown as {
  defineVaporAsyncComponent: typeof vue.defineAsyncComponent;
  useInstanceInfo?: () => { isVapor: boolean } | null;
};

export { defineVaporAsyncComponent };

export const defineFixtureAsyncComponent: typeof vue.defineAsyncComponent = (source) => {
  const define = useInstanceInfo?.()?.isVapor
    ? defineVaporAsyncComponent
    : vue.defineAsyncComponent;
  return define(source);
};
