import { expect } from 'vitest';
import MeterSuspense from '../../test/fixtures/MeterSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a label that Suspense discards does not name the meter', async () => {
  const { discard, root } = await mountPending(MeterSuspense);
  expect(root.querySelector('[role=meter]')).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(root.querySelector('[role=meter]')).not.toHaveAttribute('aria-labelledby');
});
