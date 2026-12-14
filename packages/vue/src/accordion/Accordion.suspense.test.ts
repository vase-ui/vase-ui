import { expect } from 'vitest';
import AccordionSuspense from '../../test/fixtures/AccordionSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('the panel drops the id of a trigger that Suspense discards', async () => {
  const { discard, root } = await mountPending(AccordionSuspense);
  const panel = root.querySelector('[role=region]');
  expect(panel).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(panel).not.toHaveAttribute('aria-labelledby');
});
