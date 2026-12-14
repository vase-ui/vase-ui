import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import PreviewCardSuspense from '../../test/fixtures/PreviewCardSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a click inside the visible popup keeps it open after a discard', async () => {
  const { root, discard } = await mountPending(PreviewCardSuspense);
  await discard();
  const trigger = root.querySelector('a');
  expect(trigger).toHaveAttribute('data-popup-open');
  await userEvent.click(document.querySelector<HTMLElement>('#inside')!);
  expect(trigger).toHaveAttribute('data-popup-open');
});
