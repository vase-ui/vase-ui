import { expect } from 'vitest';
import { nextTick, reactive } from 'vue';
import ComboboxPendingEmpty from '../../test/fixtures/ComboboxPendingEmpty.vue';
import ComboboxPendingList from '../../test/fixtures/ComboboxPendingList.vue';
import ComboboxPendingPopup from '../../test/fixtures/ComboboxPendingPopup.vue';
import ComboboxPendingPositioner from '../../test/fixtures/ComboboxPendingPositioner.vue';
import ComboboxSuspense from '../../test/fixtures/ComboboxSuspense.vue';
import { mount } from '../../test/render';
import { checkFocusReturn, mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest(
  'the trigger and list recover their names and roles after Suspense discards an input and labels',
  async () => {
    const { discard, root } = await mountPending(ComboboxSuspense);
    await discard();
    expect(root.querySelector('button')).toHaveAttribute('role', 'combobox');
    expect(root.querySelector('button')).not.toHaveAttribute('aria-labelledby');
    expect(root.querySelector('[role=group]')).not.toHaveAttribute('aria-labelledby');
    expect(root.querySelector('[role=listbox]')).toHaveAttribute('aria-label', 'Choose');
  },
);

suspenseTest('Escape passes an empty list after Suspense discards Empty', async () => {
  const { discard, root } = await mountPending(ComboboxPendingEmpty);
  await discard();
  const input = root.querySelector('input')!;
  const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  input.dispatchEvent(escape);
  await nextTick();
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(escape.defaultPrevented).toBe(false);
});

suspenseTest('the input controls the remaining list after a discard', async () => {
  const { discard, root } = await mountPending(ComboboxPendingList);
  expect(root.querySelector('input')).toHaveAttribute('aria-controls', 'old');
  await discard();
  expect(root.querySelector('input')).toHaveAttribute('aria-controls', 'current');
});

suspenseTest('a trigger has no popup side before reveal', async () => {
  const { discard, root } = await mountPending(ComboboxPendingPositioner);
  expect(root.querySelector('button')).not.toHaveAttribute('data-popup-side');
  await discard();
  expect(root.querySelector('button')).not.toHaveAttribute('data-popup-side');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(ComboboxPendingPopup);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(ComboboxPendingPopup),
);

suspenseTest(
  'a trigger keeps the side of the visible popup after a positioner discard',
  async () => {
    const scene = reactive({ pending: false, live: true });
    const { root } = mount(ComboboxPendingPositioner, { scene });
    const trigger = root.querySelector('button')!;
    await waitFor(() => expect(trigger).toHaveAttribute('data-popup-side'));
    const side = trigger.getAttribute('data-popup-side');
    const discard = await showPending(scene);
    await discard();
    expect(trigger).toHaveAttribute('data-popup-side', side);
  },
);
