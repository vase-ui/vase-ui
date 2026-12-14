import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import TabsReveal from '../../test/fixtures/TabsReveal.vue';
import TabsSuspense from '../../test/fixtures/TabsSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the tab drops the id of a panel that Suspense discards', async () => {
  const { discard, root } = await mountPending(TabsSuspense);
  const tab = root.querySelector('[role=tab]');
  expect(tab).toHaveAttribute('aria-controls', 'old');
  await discard();
  expect(tab).not.toHaveAttribute('aria-controls');
});

suspenseTest('a change before reveal has the direction of the two tabs', async () => {
  const scene = reactive({ value: 'a' });
  const { promise, resolve } = Promise.withResolvers<void>();
  const { root } = mount(TabsReveal, { scene, gate: promise });
  await nextTick();
  expect(root.querySelector('[data-pending]')).toBeInTheDocument();
  scene.value = 'b';
  await nextTick();
  resolve();
  await waitFor(() => expect(root.querySelector('[role=tablist]')).toBeInTheDocument());
  expect(root.querySelector('[role=tablist]')).toHaveAttribute(
    'data-activation-direction',
    'right',
  );
});
