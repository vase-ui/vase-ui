import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { reactive } from 'vue';
import SelectPendingPopup from '../../test/fixtures/SelectPendingPopup.vue';
import SelectPendingPositioner from '../../test/fixtures/SelectPendingPositioner.vue';
import SelectPendingValue from '../../test/fixtures/SelectPendingValue.vue';
import SelectSuspense from '../../test/fixtures/SelectSuspense.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mount } from '../../test/render';
import { checkFocusReturn, mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest(
  'the select drops discarded names and restores the scrollbar after it loses its arrow',
  async () => {
    const { discard, root } = await mountPending(SelectSuspense);
    await discard();
    expect(root.querySelector('button')).not.toHaveAttribute('aria-labelledby');
    expect(document.querySelector('[role=group]')).not.toHaveAttribute('aria-labelledby');
    const list = document.querySelector('[role=listbox]');
    expect(list).toHaveAttribute('aria-label', 'Choose');
    expect(list).not.toHaveClass('vase-ui-disable-scrollbar');
  },
);

suspenseTest('a trigger has no popup side before reveal', async () => {
  const { discard, root } = await mountPending(SelectPendingPositioner);
  expect(isScrollLocked()).toBe(false);
  expect(root.querySelector('button')).not.toHaveAttribute('data-popup-side');
  await discard();
  expect(root.querySelector('button')).not.toHaveAttribute('data-popup-side');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(SelectPendingPopup, { inline: true });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
  expect(root.querySelector('button')).toHaveAttribute('aria-expanded', 'true');
  await userEvent.click(document.querySelector<HTMLElement>('#inside')!);
  expect(root.querySelector('button')).toHaveAttribute('aria-expanded', 'true');
});

suspenseTest('the trigger still controls the visible list after a discard', async () => {
  const { discard, root } = await mountPending(SelectPendingPopup, { list: true });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'list');
});

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(SelectPendingPopup),
);

suspenseTest(
  'a trigger keeps the side of the visible popup after a positioner discard',
  async () => {
    const scene = reactive({ pending: false, live: true });
    const { root } = mount(SelectPendingPositioner, { scene });
    const trigger = root.querySelector('button')!;
    await waitFor(() => expect(trigger).toHaveAttribute('data-popup-side'));
    const side = trigger.getAttribute('data-popup-side');
    expect(isScrollLocked()).toBe(false);
    const discard = await showPending(scene);
    expect(isScrollLocked()).toBe(false);
    await discard();
    expect(trigger).toHaveAttribute('data-popup-side', side);
  },
);

suspenseTest('the item text aligns with the visible value after a discard', async () => {
  const scene = reactive({ pending: false });
  const { root } = mount(SelectPendingValue, { scene });
  const discard = await showPending(scene);
  await discard();
  await userEvent.click(root.querySelector('button')!);
  const value = root.querySelector('#value')!;
  await waitFor(() => {
    const text = document.querySelector('#text')!;
    expect(
      Math.abs(text.getBoundingClientRect().left - value.getBoundingClientRect().left),
    ).toBeLessThan(2);
  });
});
