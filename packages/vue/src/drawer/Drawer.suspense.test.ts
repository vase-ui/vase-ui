import { expect } from 'vitest';
import DrawerPendingPopup from '../../test/fixtures/DrawerPendingPopup.vue';
import DrawerSuspense from '../../test/fixtures/DrawerSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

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
