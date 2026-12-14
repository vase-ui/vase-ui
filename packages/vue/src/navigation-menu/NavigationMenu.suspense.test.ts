import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import NavigationMenuPendingContent from '../../test/fixtures/NavigationMenuPendingContent.vue';
import NavigationMenuPendingPopup from '../../test/fixtures/NavigationMenuPendingPopup.vue';
import NavigationMenuPendingViewport from '../../test/fixtures/NavigationMenuPendingViewport.vue';
import NavigationMenuReveal from '../../test/fixtures/NavigationMenuReveal.vue';
import NavigationMenuSuspense from '../../test/fixtures/NavigationMenuSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, showPending, suspenseTest } from '../../test/suspense';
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

suspenseTest('the trigger has no aria-controls before the viewport mounts', async () => {
  const { discard, root } = await mountPending(NavigationMenuPendingViewport);
  expect(root.querySelector('button')).not.toHaveAttribute('aria-controls');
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

suspenseTest('the visible viewport keeps its content and trigger after a discard', async () => {
  const scene = reactive({ pending: false, live: true });
  const { root } = mount(NavigationMenuPendingViewport, { scene });
  await waitFor(() => expect(root.querySelector('#viewport #first')).toBeInTheDocument());
  const content = root.querySelector('#first');
  const discard = await showPending(scene);
  expect(root.querySelector('#viewport #first')).toBe(content);
  await discard();
  expect(root.querySelector('#viewport #first')).toBe(content);
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'first');
});

suspenseTest('the visible popup keeps its width and accepts a click after a discard', async () => {
  const scene = reactive({ pending: false });
  const { root } = mount(NavigationMenuPendingPopup, { scene });
  const width = () =>
    root.querySelector<HTMLElement>('#placed')!.style.getPropertyValue('--positioner-width');
  await waitFor(() => expect(width()).toBe('200px'));
  const discard = await showPending(scene);
  await discard();
  expect(width()).toBe('200px');
  await userEvent.click(root.querySelector<HTMLElement>('#inside')!);
  expect(root.querySelector('button')).toHaveAttribute('aria-expanded', 'true');
});
