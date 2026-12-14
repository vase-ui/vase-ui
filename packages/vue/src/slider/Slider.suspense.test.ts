import { expect } from 'vitest';
import SliderSuspense from '../../test/fixtures/SliderSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('a thumb after a discard has the first value and no obsolete label', async () => {
  const { discard, root } = await mountPending(SliderSuspense);
  await discard();
  const input = root.querySelector('input');
  expect(input).toHaveValue('25');
  expect(input).not.toHaveAttribute('aria-labelledby');
});
