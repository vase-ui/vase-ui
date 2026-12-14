import { expect } from 'vitest';
import AvatarSuspense from '../../test/fixtures/AvatarSuspense.vue';
import { mountPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the fallback returns when Suspense discards a loaded image', async () => {
  const { discard, root } = await mountPending(AvatarSuspense);
  await waitFor(() => expect(root.querySelector('b')).toHaveTextContent('loaded'));
  await discard();
  expect(root).toHaveTextContent('JD');
});
