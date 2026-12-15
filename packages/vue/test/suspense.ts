import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive, type Component } from 'vue';
import { probeTest, supports } from './probes';
import { mount } from './render';
import { waitFor } from './waitFor';

export const suspenseTest = probeTest(
  supports.suspense,
  'This app lacks Suspense fallback and reveal (vuejs/rfcs#838).',
);
export const replacementTest = probeTest(
  supports.replacement,
  'This app lacks Suspense branch replacement (vuejs/rfcs#838).',
);

export async function showPending(scene: { pending: boolean }) {
  scene.pending = true;
  await waitFor(() => expect(document.querySelector('[data-pending]')).toBeInTheDocument());
  await nextTick();
  return async () => {
    scene.pending = false;
    await nextTick();
    expect(document.querySelector('[data-pending]')).toBeNull();
  };
}

export async function mountPending(component: Component, props: Record<string, unknown> = {}) {
  const scene = reactive({ pending: true });
  const result = mount(component, { ...props, scene });
  return { ...result, discard: await showPending(scene) };
}

export async function checkFocusReturn(component: Component) {
  const scene = reactive({ pending: false });
  const { root } = mount(component, { scene, closed: true });
  const trigger = root.querySelector('button')!;
  await userEvent.click(trigger);
  await waitFor(() =>
    expect(document.querySelector('#live')?.contains(document.activeElement)).toBe(true),
  );
  const discard = await showPending(scene);
  await discard();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  expect(trigger).toHaveFocus();
}
