import { expect } from 'vitest';
import CalendarSuspense from '../../test/fixtures/CalendarSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a caption that Suspense discards does not name the grid', async () => {
  const { discard, root } = await mountPending(CalendarSuspense);
  const grid = root.querySelector('[role=grid]');
  expect(grid).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(grid).not.toHaveAttribute('aria-labelledby');
});
