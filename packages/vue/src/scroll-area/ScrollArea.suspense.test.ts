import { expect } from 'vitest';
import { reactive } from 'vue';
import ScrollAreaPendingContent from '../../test/fixtures/ScrollAreaPendingContent.vue';
import ScrollAreaSuspense from '../../test/fixtures/ScrollAreaSuspense.vue';
import { mount } from '../../test/render';
import { mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest(
  'the remaining viewport, scrollbar and thumb get their sizes after a discard',
  async () => {
    const { discard, root } = await mountPending(ScrollAreaSuspense);
    await discard();
    const area = root.querySelector<HTMLElement>('.area')!;
    const thumb = root.querySelector<HTMLElement>('.thumb')!;
    expect(thumb.style.getPropertyValue('--scroll-area-thumb-height')).toBe('50px');
    expect(area.style.getPropertyValue('--scroll-area-corner-width')).toBe('0px');
  },
);

suspenseTest('the viewport detects overflow after Suspense discards Content', async () => {
  const { discard, root } = await mountPending(ScrollAreaPendingContent);
  await discard();
  const row = root.querySelector<HTMLElement>('.row')!;
  // Wait for the first resize report and the measure in the next frame.
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  row.style.height = '300px';
  await waitFor(() => expect(root.querySelector('.viewport')).toHaveAttribute('tabindex', '0'));
});

suspenseTest(
  'the visible thumb follows a resize while another viewport waits for reveal',
  async () => {
    const scene = reactive({ pending: false });
    const { root } = mount(ScrollAreaSuspense, { scene });
    const thumb = root.querySelector<HTMLElement>('.thumb')!;
    const height = () => thumb.style.getPropertyValue('--scroll-area-thumb-height');
    await waitFor(() => expect(height()).toBe('50px'));
    const discard = await showPending(scene);
    root.querySelector<HTMLElement>('.row')!.style.height = '400px';
    await waitFor(() => expect(height()).toBe('25px'));
    const area = root.querySelector<HTMLElement>('.area')!;
    expect(area.style.getPropertyValue('--scroll-area-corner-width')).toBe('0px');
    await discard();
    expect(height()).toBe('25px');
  },
);
