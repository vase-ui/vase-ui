import { expect } from 'vitest';
import { reactive } from 'vue';
import DrawerPendingHeight from '../../test/fixtures/DrawerPendingHeight.vue';
import DrawerPendingPopup from '../../test/fixtures/DrawerPendingPopup.vue';
import DrawerSuspense from '../../test/fixtures/DrawerSuspense.vue';
import { mount } from '../../test/render';
import { checkFocusReturn, mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest(
  'the only trigger reports the open drawer after Suspense discards a swipe area',
  async () => {
    const { discard, root } = await mountPending(DrawerSuspense);
    const trigger = root.querySelector('button');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await discard();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  },
);

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(DrawerPendingPopup);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(DrawerPendingPopup),
);

suspenseTest(
  'a parent drawer keeps the height of the visible child before and after a discard',
  async () => {
    const scene = reactive({ pending: false });
    const { root } = mount(DrawerPendingHeight, { scene });
    const parent = root.querySelector<HTMLElement>('#parent')!;
    const height = () => parent.style.getPropertyValue('--drawer-frontmost-height');
    await waitFor(() => expect(height()).toBe('300px'));
    const discard = await showPending(scene);
    expect(height()).toBe('300px');
    await discard();
    expect(parent).toHaveAttribute('data-nested-drawer-open');
    expect(height()).toBe('300px');
  },
);
