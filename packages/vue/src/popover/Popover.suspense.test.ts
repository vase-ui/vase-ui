import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import PopoverPendingPopup from '../../test/fixtures/PopoverPendingPopup.vue';
import PopoverPendingPortal from '../../test/fixtures/PopoverPendingPortal.vue';
import PopoverPendingPositioner from '../../test/fixtures/PopoverPendingPositioner.vue';
import PopoverPendingViewport from '../../test/fixtures/PopoverPendingViewport.vue';
import PopoverReveal from '../../test/fixtures/PopoverReveal.vue';
import PopoverSuspense from '../../test/fixtures/PopoverSuspense.vue';
import { mount } from '../../test/render';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the popup drops the focus trap and the labels that Suspense discards', async () => {
  const { discard } = await mountPending(PopoverSuspense);
  const popup = document.querySelector('[role=dialog]');
  expect(popup).toHaveAttribute('aria-labelledby', 'title');
  expect(popup).toHaveAttribute('aria-describedby', 'hint');
  expect(popup).toHaveAttribute('aria-modal', 'true');
  await discard();
  expect(popup).not.toHaveAttribute('aria-labelledby');
  expect(popup).not.toHaveAttribute('aria-describedby');
  expect(popup).not.toHaveAttribute('aria-modal');
});

suspenseTest('a discarded positioner releases the page for scroll and clicks', async () => {
  const { discard } = await mountPending(PopoverPendingPositioner);
  expect(document.querySelector('body > div[role=presentation]')).toBeInTheDocument();
  expect(isScrollLocked()).toBe(true);
  await discard();
  expect(document.querySelector('body > div[role=presentation]')).toBeNull();
  expect(isScrollLocked()).toBe(false);
});

suspenseTest('the positioner drops the size of a discarded viewport', async () => {
  const { discard } = await mountPending(PopoverPendingViewport);
  const element = document.querySelector<HTMLElement>('#placed')!;
  await waitFor(() => expect(element.style.getPropertyValue('--positioner-width')).toBe('120px'));
  await discard();
  expect(element.style.getPropertyValue('--positioner-width')).toBe('');
});

async function moveBeforeReveal() {
  const scene = reactive<{ value: string | null; discard?: boolean }>({ value: 'a' });
  const { promise, resolve } = Promise.withResolvers<void>();
  const { root } = mount(PopoverReveal, { scene, gate: promise });
  await nextTick();
  expect(root.querySelector('[data-pending]')).toBeInTheDocument();
  await waitFor(() => expect(root.querySelector('#viewport')).toBeInTheDocument());
  scene.value = 'b';
  await nextTick();
  return { root, scene, resolve };
}

suspenseTest('a change before reveal has the direction of the two triggers', async () => {
  const { root, resolve } = await moveBeforeReveal();
  resolve();
  await waitFor(() => expect(root.querySelector('#b')).toBeInTheDocument());
  expect(root.querySelector('#viewport')).toHaveAttribute('data-activation-direction', 'right ');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(PopoverPendingPopup);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('a discarded pair of triggers gives the viewport no direction', async () => {
  const { root, scene } = await moveBeforeReveal();
  scene.discard = true;
  await nextTick();
  expect(root.querySelector('#viewport')).not.toHaveAttribute('data-activation-direction');
});

suspenseTest('a move that ends before reveal gives the viewport no direction', async () => {
  const { root, scene, resolve } = await moveBeforeReveal();
  scene.value = null;
  await nextTick();
  resolve();
  await waitFor(() => expect(root.querySelector('#b')).toBeInTheDocument());
  expect(root.querySelector('#viewport')).not.toHaveAttribute('data-activation-direction');
});

suspenseTest(
  'a discarded portal cannot keep the visible popup in the page after close',
  async () => {
    const { root, discard } = await mountPending(PopoverPendingPortal);
    await waitFor(() => expect(document.querySelector('#main')).toBeInTheDocument());
    await discard();
    root.querySelector('button')!.click();
    await waitFor(() => expect(document.querySelector('#main')).toBeNull());
  },
);
