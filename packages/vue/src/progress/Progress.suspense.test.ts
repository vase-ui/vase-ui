import { expect } from 'vitest';
import ProgressSuspense from '../../test/fixtures/ProgressSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a label that Suspense discards does not name the progress bar', async () => {
  const { discard, root } = await mountPending(ProgressSuspense);
  expect(root.querySelector('[role=progressbar]')).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(root.querySelector('[role=progressbar]')).not.toHaveAttribute('aria-labelledby');
});
