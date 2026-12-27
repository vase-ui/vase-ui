import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { reactive } from 'vue';
import MenuPendingInput from '../../test/fixtures/MenuPendingInput.vue';
import MenuPendingPopup from '../../test/fixtures/MenuPendingPopup.vue';
import MenuPendingPositioner from '../../test/fixtures/MenuPendingPositioner.vue';
import MenuPendingSubmenu from '../../test/fixtures/MenuPendingSubmenu.vue';
import MenuSuspense from '../../test/fixtures/MenuSuspense.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mount } from '../../test/render';
import { checkFocusReturn, mountPending, showPending, suspenseTest } from '../../test/suspense';
import { waitFor } from '../../test/waitFor';

suspenseTest('the menu shows its empty text after Suspense discards the only item', async () => {
  const { discard } = await mountPending(MenuSuspense);

  const status = document.querySelector('[role=status]');
  expect(status).toBeEmptyDOMElement();
  await discard();
  await waitFor(() => expect(status).toHaveTextContent('None'));
});

suspenseTest('a positioner permits page scroll and clicks before reveal', async () => {
  const { discard } = await mountPending(MenuPendingPositioner);
  expect(document.querySelector('body > div[role=presentation]')).toBeNull();
  expect(isScrollLocked()).toBe(false);
  await discard();
  expect(document.querySelector('body > div[role=presentation]')).toBeNull();
  expect(isScrollLocked()).toBe(false);
});

suspenseTest('the submenu takes the name of its new trigger after a discard', async () => {
  const { discard } = await mountPending(MenuPendingSubmenu);
  await discard();
  expect(document.querySelector('#sub')).toHaveAttribute('aria-labelledby', 'current');
});

suspenseTest('the trigger still controls the visible popup after a discard', async () => {
  const { discard, root } = await mountPending(MenuPendingPopup);
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
  expect(root.querySelector('button')).toHaveAttribute('aria-expanded', 'true');
  await userEvent.click(document.querySelector<HTMLElement>('#inside')!);
  expect(root.querySelector('button')).toHaveAttribute('aria-expanded', 'true');
});

suspenseTest('the trigger still controls the visible list after a discard', async () => {
  const { discard, root } = await mountPending(MenuPendingPopup, { list: true });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'list');
  expect(document.querySelector('#list')).toHaveAttribute('role', 'menu');
  expect(document.querySelector('#live')).toHaveAttribute('role', 'presentation');
});

suspenseTest('Escape returns focus to the trigger after a popup discard', () =>
  checkFocusReturn(MenuPendingPopup),
);

suspenseTest(
  'a modal popup keeps the scroll lock and click block after a positioner discard',
  async () => {
    const scene = reactive({ pending: false, live: true });
    mount(MenuPendingPositioner, { scene });
    await waitFor(() => expect(isScrollLocked()).toBe(true));
    const discard = await showPending(scene);
    await discard();
    expect(document.querySelector('body > div[role=presentation]')).toBeInTheDocument();
    expect(isScrollLocked()).toBe(true);
  },
);

suspenseTest(
  'ArrowDown on an item returns focus to the visible filter after a discard',
  async () => {
    const { discard } = await mountPending(MenuPendingInput);
    await discard();
    const item = document.querySelector<HTMLElement>('[role=menuitem]')!;
    item.focus();
    expect(item).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.querySelector('input')).toHaveFocus();
  },
);
