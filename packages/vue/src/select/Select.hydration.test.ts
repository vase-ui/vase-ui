import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import SelectInField from '../../test/fixtures/SelectInField.vue';
import SelectLabels from '../../test/fixtures/SelectLabels.vue';
import SelectParts from '../../test/fixtures/SelectParts.vue';
import { within } from '../../test/queries';
import { hydrate, renderOnServer } from '../../test/render';
import { waitFor } from '../../test/waitFor';

const listboxOf = (root: ParentNode) => root.querySelector('[role="listbox"]');

describe('server render and hydration', () => {
  test.each([
    { name: 'item label', value: 'apple', selector: 'b', text: 'Apple' },
    {
      name: 'placeholder',
      value: undefined,
      selector: '[data-testid="placeholder"]',
      text: 'Pick one',
    },
  ])('hydrates the component of the $name in place', async ({ value, selector, text }) => {
    const root = await renderOnServer('SelectLabels', { value });
    const label = root.querySelector(selector);
    expect(label).toHaveTextContent(text);
    hydrate(SelectLabels, { value }, root);
    await nextTick();
    expect(root.querySelector(selector)).toBe(label);
  });

  test.each([
    { name: 'a closed root', props: { root: { defaultValue: 'banana', name: 'fruit' } } },
    { name: 'an open root', props: { root: { defaultOpen: true, name: 'fruit' } } },
  ])(
    'the server HTML of $name has the root element, the label, the trigger and the form inputs, and no popup',
    async ({ props }) => {
      const root = await renderOnServer('SelectParts', { ...props, label: {} });
      const element = root.querySelector('[data-testid="root"]')!;
      expect(element.localName).toBe('div');
      expect(element.querySelector('[data-testid="label"]')).not.toBe(null);
      expect(element.querySelector('button[role="combobox"]')).not.toBe(null);
      expect(element.querySelector('input[aria-hidden="true"]')).not.toBe(null);
      expect(element.querySelector('input[type="hidden"][name="fruit"]')).not.toBe(null);
      expect(listboxOf(root)).toBe(null);
    },
  );

  test('the trigger has the text of the value in the server HTML', async () => {
    const root = await renderOnServer('SelectParts', {
      root: { defaultValue: 'banana', items: { banana: 'Yellow banana' } },
    });
    expect(root.querySelector('button')).toHaveTextContent('Yellow banana');
  });

  test.each([
    {
      name: 'a disabled trigger',
      fixture: 'SelectParts',
      component: SelectParts,
      props: {
        root: { name: 'fruit', defaultValue: 'banana' },
        trigger: { disabled: true, focusableWhenDisabled: true },
      },
      inputDisabled: false,
    },
    {
      name: 'a disabled root',
      fixture: 'SelectParts',
      component: SelectParts,
      props: {
        root: { disabled: true, name: 'fruit', defaultValue: 'banana' },
        trigger: { focusableWhenDisabled: true },
      },
      inputDisabled: true,
    },
    {
      name: 'a disabled field',
      fixture: 'SelectInField',
      component: SelectInField,
      props: {
        field: { disabled: true },
        root: { name: 'letter', defaultValue: 'a' },
        trigger: { focusableWhenDisabled: true },
      },
      inputDisabled: true,
    },
  ])(
    'the server HTML of $name with focusableWhenDisabled has aria-disabled and no disabled, and hydrates without a mismatch',
    async ({ fixture, component, props, inputDisabled }) => {
      const root = await renderOnServer(fixture, props);
      const trigger = root.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
      const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]')!;
      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(trigger).not.toHaveAttribute('disabled');
      expect(hidden.disabled).toBe(inputDisabled);
      hydrate(component, props, root);
      await nextTick();
      expect(root.querySelector('[role="combobox"]')).toBe(trigger);
      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(trigger).not.toHaveAttribute('disabled');
      trigger.focus();
      expect(trigger).toHaveFocus();
      await userEvent.click(trigger, { force: true });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
  );

  test('VUE-51: the server HTML names a label that comes after the trigger, and the page hydrates with no message', async () => {
    const props = { labelAfter: {}, root: { defaultValue: 'banana' } };
    const root = await renderOnServer('SelectParts', props);
    const trigger = root.querySelector('button')!;
    const label = root.querySelector('[data-testid="label"]')!;
    expect(trigger).toHaveAttribute('aria-labelledby', label.id);
    hydrate(SelectParts, props, root);
    await nextTick();
    expect(root.querySelector('button')).toBe(trigger);
    await userEvent.click(trigger);
    await waitFor(() => expect(listboxOf(document.body)).not.toBe(null));
  });

  test('a disabled portal of an open root renders the popup in place, hidden until its first place', async () => {
    const props = { root: { defaultOpen: true }, portal: { disabled: true } };
    const root = await renderOnServer('SelectParts', props);
    const popup = listboxOf(root)!;
    expect(popup).not.toBe(null);
    const positioner = popup.parentElement!;
    expect(positioner.style.opacity).toBe('0');
    hydrate(SelectParts, props, root);
    await nextTick();
    expect(listboxOf(root)).toBe(popup);
    await waitFor(() => expect(positioner.style.opacity).toBe(''));
  });

  test.each([
    { name: 'Select.List', list: {}, testId: 'list', trigger: {} },
    { name: 'Select.Popup', list: undefined, testId: 'popup', trigger: {} },
    { name: 'Select.List', list: {}, testId: 'list', trigger: { 'aria-label': 'Region' } },
    {
      name: 'Select.Popup',
      list: undefined,
      testId: 'popup',
      trigger: { 'aria-label': 'Region' },
    },
  ])(
    'the server HTML of an open select with a disabled portal names its $name with the trigger $trigger, also when a Field.Label comes after the select, and the page hydrates with no message',
    async ({ list, testId, trigger }) => {
      const props = {
        root: { defaultOpen: true },
        portal: { disabled: true },
        trigger,
        labelAfter: true,
        ...(list && { list }),
      };
      const root = await renderOnServer('SelectInField', props);
      const label = root.querySelector('label')!;
      const target = root.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!;
      const expectName = () => {
        const given = trigger['aria-label'];
        expect(target.getAttribute('aria-label')).toBe(given ?? null);
        expect(target.getAttribute('aria-labelledby')).toBe(given ? null : label.id);
      };
      expectName();
      hydrate(SelectInField, props, root);
      await waitFor(() => expect(target.checkVisibility({ opacityProperty: true })).toBe(true));
      expect(root.querySelector(`[data-testid="${testId}"]`)).toBe(target);
      expectName();
      const name = trigger['aria-label'] ?? 'Letter';
      expect(within(root).getByRole('listbox', { name })).toBe(target);
    },
  );
});
