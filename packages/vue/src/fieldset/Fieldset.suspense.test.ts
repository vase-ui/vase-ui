import { expect } from 'vitest';
import FieldsetSuspense from '../../test/fixtures/FieldsetSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a legend that Suspense discards does not name the fieldset', async () => {
  const { discard, root } = await mountPending(FieldsetSuspense);
  expect(root.querySelector('fieldset')).toHaveAttribute('aria-labelledby', 'old');
  await discard();
  expect(root.querySelector('fieldset')).not.toHaveAttribute('aria-labelledby');
});
