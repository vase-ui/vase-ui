import { expect, inject, test } from 'vitest';
import { nextTick, reactive, type Component } from 'vue';
import { mount } from './render';
import { waitFor } from './waitFor';

// Vue 3.6 defers the branch only in a virtual DOM app.
export const suspenseTest = test.skipIf(inject('app').startsWith('vapor'));

export async function mountPending(component: Component, props: Record<string, unknown> = {}) {
  const scene = reactive({ pending: true });
  const result = mount(component, { ...props, scene });
  await waitFor(() => expect(document.querySelector('[data-pending]')).toBeInTheDocument());
  await nextTick();
  return {
    ...result,
    async discard() {
      scene.pending = false;
      await nextTick();
      expect(document.querySelector('[data-pending]')).toBeNull();
    },
  };
}
