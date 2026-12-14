import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import TooltipSuspense from '../../test/fixtures/TooltipSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a click inside the visible popup keeps it open after a discard', async () => {
  const { root, discard } = await mountPending(TooltipSuspense);
  await discard();
  const trigger = root.querySelector('button');
  expect(trigger).toHaveAttribute('data-popup-open');
  await userEvent.click(document.querySelector<HTMLElement>('#inside')!);
  expect(trigger).toHaveAttribute('data-popup-open');
});
