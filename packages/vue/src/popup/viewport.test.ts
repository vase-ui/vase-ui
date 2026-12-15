import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import PopupLayout from '../../test/fixtures/PopupLayout.vue';
import { mount } from '../../test/render';
import { waitSingleFrame } from '../../test/wait';
import { waitFor } from '../../test/waitFor';

test('gives the size of the popup of an element slot to the positioner', async () => {
  mount(PopupLayout);
  await waitSingleFrame();
  const positioner = document.querySelector<HTMLElement>('[data-testid="positioner"]')!;
  const popup = document.querySelector<HTMLElement>('[data-testid="popup"]')!;
  const width = () => positioner.style.getPropertyValue('--positioner-width');
  expect(width()).toBe('120px');
  expect(popup.style.getPropertyValue('--popup-width')).toBe('');
  await userEvent.click(page.getByRole('button', { name: 'Resize' }));
  await waitFor(() => expect(width()).toBe('180px'));
  expect(popup.style.getPropertyValue('--popup-width')).toBe('');
});
