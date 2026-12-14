import * as vue from 'vue';

// Only the Vue 3.6 projects load async Vapor components.
export const { defineVaporAsyncComponent } = vue as unknown as {
  defineVaporAsyncComponent: typeof vue.defineAsyncComponent;
};
