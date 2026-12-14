import { expect } from 'vitest';
import SelectPendingPopup from '../../test/fixtures/SelectPendingPopup.vue';
import SelectPendingPositioner from '../../test/fixtures/SelectPendingPositioner.vue';
import SelectSuspense from '../../test/fixtures/SelectSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest(
  'the select drops discarded names and restores the scrollbar after it loses its arrow',
  async () => {
    const { discard, root } = await mountPending(SelectSuspense);
    await discard();
    expect(root.querySelector('button')).not.toHaveAttribute('aria-labelledby');
    expect(document.querySelector('[role=group]')).not.toHaveAttribute('aria-labelledby');
    const list = document.querySelector('[role=listbox]');
    expect(list).toHaveAttribute('aria-label', 'Choose');
    expect(list).not.toHaveClass('vase-ui-disable-scrollbar');
  },
);

suspenseTest('a trigger drops the popup side after Suspense discards the positioner', async () => {
  const { discard, root } = await mountPending(SelectPendingPositioner);
  expect(root.querySelector('button')).toHaveAttribute('data-popup-side');
  await discard();
  expect(root.querySelector('button')).not.toHaveAttribute('data-popup-side');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(SelectPendingPopup, { list: false });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('the trigger still controls the visible list after a discard', async () => {
  const { discard, root } = await mountPending(SelectPendingPopup, { list: true });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'list');
});
