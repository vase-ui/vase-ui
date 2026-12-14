import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import NavigationMenuPendingContent from '../../test/fixtures/NavigationMenuPendingContent.vue';
import NavigationMenuPendingViewport from '../../test/fixtures/NavigationMenuPendingViewport.vue';
import NavigationMenuReveal from '../../test/fixtures/NavigationMenuReveal.vue';
import NavigationMenuSuspense from '../../test/fixtures/NavigationMenuSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('a portal in the content uses the target of the replacement portal', async () => {
  const { discard, root } = await mountPending(NavigationMenuSuspense);
  await discard();
  await waitFor(() => expect(root.querySelector('#current #target')).toBeInTheDocument());
});

suspenseTest('the trigger still controls the visible content after a discard', async () => {
  const { discard, root } = await mountPending(NavigationMenuPendingContent);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'current');
});

suspenseTest('a trigger drops aria-controls when its viewport is discarded', async () => {
  const { discard, root } = await mountPending(NavigationMenuPendingViewport);
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'first');
  await discard();
  expect(root.querySelector('button')).not.toHaveAttribute('aria-controls');
});

suspenseTest('a change before reveal has the direction of the two triggers', async () => {
  const scene = reactive({ value: 'a' });
  const { promise, resolve } = Promise.withResolvers<void>();
  const { root } = mount(NavigationMenuReveal, { scene, gate: promise });
  await nextTick();
  expect(root.querySelector('[data-pending]')).toBeInTheDocument();
  scene.value = 'b';
  await nextTick();
  resolve();
  await waitFor(() => expect(root.querySelector('#b')).toBeInTheDocument());
  expect(root.querySelector('#b')).toHaveAttribute('data-activation-direction', 'right');
});
