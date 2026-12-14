import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import AvatarSuspense from '../../test/fixtures/AvatarSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the fallback stays visible if an image loads before reveal', async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const { discard, root } = await mountPending(AvatarSuspense, { onLoad: resolve });
  await promise;
  await nextTick();
  expect(root.querySelector('#fallback')).toBeVisible();
  await discard();
  expect(root.querySelector('#fallback')).toBeVisible();
});

suspenseTest(
  'the loaded image stays visible after another image leaves before reveal',
  async () => {
    const scene = reactive({ pending: false, live: true });
    const { root } = mount(AvatarSuspense, { scene });
    await waitFor(() => expect(root.querySelector('#picture')).toBeVisible());
    const discard = await showPending(scene);
    await discard();
    expect(root.querySelector('#picture')).toBeVisible();
    expect(root.querySelector('#fallback')).toBeNull();
  },
);
