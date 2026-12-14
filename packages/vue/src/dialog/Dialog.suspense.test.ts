import { expect } from 'vitest';
import DialogPendingPopup from '../../test/fixtures/DialogPendingPopup.vue';
import DialogSuspense from '../../test/fixtures/DialogSuspense.vue';
import { mountPending, checkFocusReturn, suspenseTest } from '../../test/suspense';

suspenseTest('the popup drops the labels that Suspense discards', async () => {
  const { discard } = await mountPending(DialogSuspense);
  const popup = document.querySelector('[role=dialog]');
  expect(popup).toHaveAttribute('aria-labelledby', 'title');
  expect(popup).toHaveAttribute('aria-describedby', 'hint');
  await discard();
  expect(popup).not.toHaveAttribute('aria-labelledby');
  expect(popup).not.toHaveAttribute('aria-describedby');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(DialogPendingPopup);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(DialogPendingPopup),
);
