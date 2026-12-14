import { expect } from 'vitest';
import MenuPendingPopup from '../../test/fixtures/MenuPendingPopup.vue';
import MenuPendingPositioner from '../../test/fixtures/MenuPendingPositioner.vue';
import MenuPendingSubmenu from '../../test/fixtures/MenuPendingSubmenu.vue';
import MenuSuspense from '../../test/fixtures/MenuSuspense.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { mountPending, suspenseTest } from '../../test/suspense';

suspenseTest('the menu shows its empty text after Suspense discards the only item', async () => {
  const { discard } = await mountPending(MenuSuspense);

  const status = document.querySelector('[role=status]');
  expect(status).toBeEmptyDOMElement();
  await discard();
  expect(status).toHaveTextContent('None');
});

suspenseTest('a discarded positioner releases the page for scroll and clicks', async () => {
  const { discard } = await mountPending(MenuPendingPositioner);
  expect(document.querySelector('body > div[role=presentation]')).toBeInTheDocument();
  expect(isScrollLocked()).toBe(true);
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
  const { discard, root } = await mountPending(MenuPendingPopup, { list: false });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'live');
});

suspenseTest('the trigger still controls the visible list after a discard', async () => {
  const { discard, root } = await mountPending(MenuPendingPopup, { list: true });
  await discard();
  expect(root.querySelector('button')).toHaveAttribute('aria-controls', 'list');
});
