import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import PopoverPendingPopup from '../../test/fixtures/PopoverPendingPopup.vue';
import PopoverPendingPortal from '../../test/fixtures/PopoverPendingPortal.vue';
import PopoverPendingPositioner from '../../test/fixtures/PopoverPendingPositioner.vue';
import PopoverPendingViewport from '../../test/fixtures/PopoverPendingViewport.vue';
import PopoverReveal from '../../test/fixtures/PopoverReveal.vue';
import PopoverSuspense from '../../test/fixtures/PopoverSuspense.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mount } from '../../test/render';
import { checkFocusReturn, mountPending, showPending, suspenseTest } from '../../test/suspense';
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

suspenseTest('a positioner permits page scroll and clicks before reveal', async () => {
  const { discard } = await mountPending(PopoverPendingPositioner);
  expect(document.querySelector('body > div[role=presentation]')).toBeNull();
  expect(isScrollLocked()).toBe(false);
  await discard();
  expect(document.querySelector('body > div[role=presentation]')).toBeNull();
  expect(isScrollLocked()).toBe(false);
});

suspenseTest('the positioner keeps the size of the visible viewport after a discard', async () => {
  const { discard } = await mountPending(PopoverPendingViewport);
  const element = document.querySelector<HTMLElement>('#placed')!;
  await waitFor(() => expect(element.style.getPropertyValue('--positioner-width')).toBe('120px'));
  await discard();
  expect(element.style.getPropertyValue('--positioner-width')).toBe('120px');
});

async function moveBeforeReveal(first?: boolean) {
  const scene = reactive<{ value: string | null; discard?: boolean; first?: boolean }>({
    value: 'a',
    first,
  });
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

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(PopoverPendingPopup),
);

suspenseTest(
  'a modal popup keeps the scroll lock and click block after a positioner discard',
  async () => {
    const scene = reactive({ pending: false, live: true });
    mount(PopoverPendingPositioner, { scene });
    await waitFor(() => expect(isScrollLocked()).toBe(true));
    const discard = await showPending(scene);
    await discard();
    expect(document.querySelector('body > div[role=presentation]')).toBeInTheDocument();
    expect(isScrollLocked()).toBe(true);
  },
);

suspenseTest('a second positioner keeps the page locked when the first leaves', async () => {
  const scene = reactive({ pending: false, live: true, replacement: false });
  mount(PopoverPendingPositioner, { scene });
  await waitFor(() => expect(isScrollLocked()).toBe(true));
  scene.replacement = true;
  await waitFor(() => expect(document.querySelector('#replacement')).toBeInTheDocument());
  scene.live = false;
  await nextTick();
  expect(document.querySelector('body > div[role=presentation]')).toBeInTheDocument();
  expect(isScrollLocked()).toBe(true);
});

suspenseTest.each([false, true])(
  'a closed popup keeps its input while another portal waits for reveal (disabled=%s)',
  async (inline) => {
    const scene = reactive({ pending: false, keep: true, inline });
    mount(PopoverPendingPortal, { scene });
    await waitFor(() => expect(document.querySelector('#main input')).toBeInTheDocument());
    const input = document.querySelector<HTMLInputElement>('#main input')!;
    input.value = 'draft';
    const discard = await showPending(scene);
    expect(document.querySelector('#main input')).toBe(input);
    await discard();
    expect(document.querySelector('#main input')).toHaveValue('draft');
  },
);

suspenseTest(
  'the viewport has no direction if the first trigger leaves before reveal',
  async () => {
    const { root, scene, resolve } = await moveBeforeReveal(true);
    scene.first = false;
    await nextTick();
    expect(root.querySelector('#a')).toBeNull();
    resolve();
    await waitFor(() => expect(root.querySelector('#b')).toBeInTheDocument());
    expect(root.querySelector('#viewport')).not.toHaveAttribute('data-activation-direction');
  },
);
