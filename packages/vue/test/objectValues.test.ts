import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import ObjectValues from './fixtures/ObjectValues.vue';
import { byTestId } from './page';
import { mount, settle } from './render';
import { waitFor } from './waitFor';

const items = '[role="option"], [role="menuitemradio"], [role="tab"], label, button[aria-expanded]';
const selected =
  '[aria-selected="true"], [aria-checked="true"], :has(:checked), [aria-expanded="true"]';

/** The items that show. */
const elements = () =>
  [...document.querySelectorAll<HTMLElement>(items)].filter(
    (element) => element !== byTestId('trigger') && element.checkVisibility(),
  );
const nameOf = (element: Element) => element.textContent!.trim();
const item = (name: string) => elements().find((element) => nameOf(element) === name)!;
const selectedNames = () =>
  elements()
    .filter((element) => element.matches(selected))
    .map(nameOf);
const contents = () =>
  [...document.querySelectorAll('.content')].map((element) => element.textContent!.trim());
const modelNames = () => document.querySelector('output')!.textContent;

/** Opens the popup of a part that has one, and waits for the items. */
async function open() {
  const trigger = byTestId('trigger');
  if (trigger) {
    await waitFor(() => expect(elements()).toEqual([]));
    await userEvent.click(trigger);
  }
  await waitFor(() => expect(elements().map(nameOf)).toEqual(['Ann', 'Bob']));
}

describe.each([
  { name: 'a deep `ref` as the model and plain objects as the items', deep: 'model' },
  { name: 'a plain object in the model and reactive items', deep: 'items' },
])('$name', ({ deep }) => {
  test.each(['select', 'combobox', 'menu', 'radio', 'tabs', 'accordion', 'navigation-menu'])(
    '%s shows the item of the model as selected, and then the item of a press',
    async (part) => {
      mount(ObjectValues, { part, deep });
      await open();
      await waitFor(() => expect(selectedNames()).toEqual(['Ann']));
      await userEvent.click(item('Bob'));
      await waitFor(() => expect(modelNames()).toBe('Bob'));
      if (part === 'select' || part === 'combobox') await open();
      await waitFor(() => expect(selectedNames()).toEqual(['Bob']));
      if (['tabs', 'accordion', 'navigation-menu'].includes(part)) {
        await waitFor(() => expect(contents()).toEqual(['Bob content']));
      }
    },
  );

  test.each(['select', 'combobox', 'menu', 'tabs'])(
    '%s gives no update for a press of the selected item',
    async (part) => {
      const { exposed } = mount(ObjectValues, { part, deep });
      await open();
      await userEvent.click(item('Ann'));
      await settle();
      expect(exposed.updates).toBe(0);
    },
  );

  test('the icon of the open navigation menu item has `data-popup-open`', async () => {
    mount(ObjectValues, { part: 'navigation-menu', deep });
    await open();
    expect(item('Ann').querySelector('[data-popup-open]')).not.toBe(null);
    expect(item('Bob').querySelector('[data-popup-open]')).toBe(null);
  });

  test.each(['select', 'combobox', 'accordion'])(
    '%s with `multiple` adds an item one time, and a second press removes it',
    async (part) => {
      mount(ObjectValues, { part, deep, multiple: true });
      await open();
      await userEvent.click(item('Bob'));
      await waitFor(() => expect(modelNames()).toBe('Ann,Bob'));
      await waitFor(() => expect(selectedNames()).toEqual(['Ann', 'Bob']));
      await userEvent.click(item('Ann'));
      await waitFor(() => expect(modelNames()).toBe('Bob'));
      await userEvent.click(item('Bob'));
      await waitFor(() => expect(modelNames()).toBe(''));
    },
  );

  test.each([
    { part: 'select', multiple: false },
    { part: 'select', multiple: true },
    { part: 'combobox', multiple: false },
    { part: 'combobox', multiple: true },
  ])(
    '$part opens with the highlight on the item of the model (multiple: $multiple)',
    async ({ part, multiple }) => {
      mount(ObjectValues, { part, deep, multiple });
      await open();
      await waitFor(() => expect(item('Ann')).toHaveAttribute('data-highlighted'));
    },
  );
});
