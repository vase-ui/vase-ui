import { expect } from 'vitest';
import CollapsibleSuspense from '../../test/fixtures/CollapsibleSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('the trigger drops the id of a panel that Suspense discards', async () => {
  const { discard, root } = await mountPending(CollapsibleSuspense);
  const trigger = root.querySelector('button');
  expect(trigger).toHaveAttribute('aria-controls', 'old');
  await discard();
  expect(trigger).not.toHaveAttribute('aria-controls');
});
