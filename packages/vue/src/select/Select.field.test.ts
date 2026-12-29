import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import { leave } from '../../test/field';
import SelectInField from '../../test/fixtures/SelectInField.vue';
import SelectParts from '../../test/fixtures/SelectParts.vue';
import { mount, settle } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { existingByTestId as byTestId } from '../../test/page';

type Attrs = Record<string, unknown>;

const trigger = () => byTestId('trigger');
const shown = (element: HTMLElement | null) => !!element?.checkVisibility();

async function mountField(props: Attrs = {}) {
  const { root, unmount } = mount(SelectInField, props);
  await nextTick();
  return {
    unmount,
    form: root.querySelector('form')!,
    field: root.querySelector<HTMLElement>('fieldset > div')!,
    text: root.querySelector<HTMLInputElement>('input[aria-hidden="true"]')!,
    label: root.querySelector('label')!,
  };
}

/** Writes the text input as the autofill of a browser does. */
function fill(input: HTMLInputElement, text: string) {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function pick(value: string) {
  await userEvent.click(trigger());
  await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
  await userEvent.click(byTestId(`item-${value}`));
  await waitFor(() => expect(shown(byTestId('popup'))).toBe(false));
}

describe('the form inputs', () => {
  test('VUE-102: the form data has the value of a hidden input, with its line break; the text input has no name', async () => {
    const { form, text } = await mountField({ noField: true, root: { name: 'letter' } });
    expect([...new FormData(form)]).toEqual([['letter', '']]);
    await pick('b');
    expect([...new FormData(form)]).toEqual([['letter', 'b\nline']]);
    expect(text).not.toHaveAttribute('name');
    expect(text.value).toBe('bline');
    expect(text.id).toBe(`${trigger().id}-hidden-input`);
    expect(text.tabIndex).toBe(-1);
  });

  test('with multiple, one hidden input for each value; a disabled select gives no entry', async () => {
    const root = reactive<Attrs>({
      name: 'letter',
      multiple: true,
      defaultValue: ['a', 'b\nline'],
    });
    const { form, text } = await mountField({ noField: true, root });
    expect([...new FormData(form)]).toEqual([
      ['letter', 'a'],
      ['letter', 'b\nline'],
    ]);
    expect(text.value).toBe('');
    root.disabled = true;
    await nextTick();
    expect([...new FormData(form)]).toEqual([]);
  });

  test('the text input is type="hidden" with no field, no name, no autocomplete and no required', async () => {
    mount(SelectParts);
    await nextTick();
    const text = byTestId('root').querySelector('input[aria-hidden="true"]')!;
    expect(text).toHaveAttribute('type', 'hidden');
  });

  test('itemToStringValue gives the text of an object value', async () => {
    const { form } = await mountField({
      noField: true,
      root: {
        name: 'letter',
        defaultValue: { id: 7 },
        itemToStringValue: (v: { id: number }) => `#${v.id}`,
      },
    });
    expect([...new FormData(form)]).toEqual([['letter', '#7']]);
  });
});

describe('the validation', () => {
  test('a required select with no value blocks the submit, and the trigger gets the focus and its ring', async () => {
    const { form, text } = await mountField({ noField: true, root: { required: true } });
    let submits = 0;
    form.addEventListener('submit', () => (submits += 1));
    await userEvent.click(document.getElementById('submit-button')!);
    expect(submits).toBe(0);
    expect(text.validity.valueMissing).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    expect(trigger().matches(':focus-visible')).toBe(true);
  });

  test('with multiple, the text input is required only while nothing is selected', async () => {
    const { text } = await mountField({ noField: true, root: { required: true, multiple: true } });
    expect(text.required).toBe(true);
    await userEvent.click(trigger());
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    await userEvent.click(byTestId('item-a'));
    await waitFor(() => expect(text.required).toBe(false));
  });

  test('VUE-115: with multiple, the field validates the empty array for a null model', async () => {
    const seen: unknown[] = [];
    await mountField({
      field: { validationMode: 'blur', validate: (value: unknown) => void seen.push(value) },
      root: { multiple: true, modelValue: null },
    });
    trigger().focus();
    await leave(trigger());
    await waitFor(() => expect(seen).toEqual([[]]));
  });

  test('BUG-1425: a required select with no value is invalid after the focus leaves it in blur mode', async () => {
    const { field } = await mountField({
      field: { validationMode: 'blur' },
      root: { required: true },
    });
    trigger().focus();
    await leave(trigger());
    await waitFor(() => expect(field).toHaveAttribute('data-invalid'));
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('the field', () => {
  test('a pick makes the field dirty and filled, and a leave makes it touched; the focus that goes into the popup is no leave', async () => {
    const { field } = await mountField({ root: { name: 'letter' } });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).toBe(byTestId('item-a')));
    await settle();
    expect(field).not.toHaveAttribute('data-touched');
    await userEvent.click(byTestId('item-a'));
    await waitFor(() => expect(field).toHaveAttribute('data-dirty'));
    expect(field).toHaveAttribute('data-filled');
    expect(trigger()).toHaveAttribute('data-filled');
    await leave(trigger());
    expect(field).toHaveAttribute('data-touched');
  });

  test('a Tab out of the popup that a press opened makes the field touched', async () => {
    const { field } = await mountField();
    await userEvent.click(trigger());
    await waitFor(() => expect(document.activeElement).toBe(byTestId('popup')));
    await userEvent.keyboard('{ArrowDown}{Tab}');
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(false));
    await waitFor(() => expect(field).toHaveAttribute('data-touched'));
  });

  test.each(['trigger', 'root', 'field'] as const)(
    'with focusableWhenDisabled, a disabled %s keeps the focus on the trigger, ignores input and its label, and leaves the field untouched at a leave',
    async (source) => {
      const props = {
        trigger: reactive({ disabled: false, focusableWhenDisabled: true }),
        root: reactive({ disabled: false, name: 'letter', defaultValue: 'a', modal: false }),
        field: reactive({ disabled: false }),
      };
      const { field, form, label } = await mountField(props);
      trigger().focus();
      props[source].disabled = true;
      await settle();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(trigger()).toHaveFocus();
      expect(trigger()).toHaveAttribute('aria-disabled', 'true');
      expect(trigger()).not.toHaveAttribute('disabled');
      expect(new FormData(form).get('letter')).toBe(source === 'trigger' ? 'a' : null);

      await userEvent.keyboard('{Enter} {ArrowDown}{ArrowUp}b');
      await userEvent.click(trigger(), { force: true });
      await userEvent.click(label, { force: true });
      expect(trigger()).toHaveAttribute('aria-expanded', 'false');
      expect(shown(byTestId('popup'))).toBe(false);
      expect(trigger()).toHaveTextContent('a');

      trigger().focus();
      await userEvent.keyboard('{Tab}');
      await settle();
      expect(document.getElementById('submit-button')).toHaveFocus();
      expect(field).not.toHaveAttribute('data-touched');

      props[source].disabled = false;
      await nextTick();
      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(byTestId('item-a')).toHaveFocus());
      props[source].disabled = true;
      await nextTick();
      await userEvent.pointer({
        coords: { x: window.innerWidth - 5, y: window.innerHeight - 5 },
        keys: '[MouseLeft]',
      });
      await waitFor(() => expect(trigger()).toHaveAttribute('aria-expanded', 'false'));
      await settle();
      expect(field).not.toHaveAttribute('data-touched');
    },
  );

  test('aria-describedby of the developer comes before the ids of the field', async () => {
    await mountField({ trigger: { 'aria-describedby': 'hint' } });
    expect(trigger()).toHaveAttribute('aria-describedby', 'hint description');
  });

  test('Field.Label names the trigger, and a click on it opens the select', async () => {
    const { label } = await mountField();
    expect(label.htmlFor).toBe(trigger().id);
    expect(trigger()).toHaveAttribute('aria-labelledby', label.id);
    expect(trigger()).toHaveAttribute('aria-describedby', 'description');
    await userEvent.click(label);
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    // The click of the label is no key press, also in WebKit, where it has `detail` 0
    // (test/measurements/select.test.ts).
    expect(byTestId('popup')).not.toHaveAttribute('data-instant');
    // A pointer open highlights no item. A key goes to the list, from the trigger or the popup.
    expect(byTestId('popup').querySelector('[data-highlighted]')).toBe(null);
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(document.activeElement).toBe(byTestId('item-a')));
  });

  test('a click on Field.Label opens the select after a press that opened it and ended away from the trigger', async () => {
    const { label } = await mountField();
    const rect = trigger().getBoundingClientRect();
    await userEvent.pointer({
      coords: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      keys: '[MouseLeft>]',
    });
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    const away = { x: 5, y: window.innerHeight - 5 };
    await userEvent.pointer({ coords: away });
    await userEvent.pointer({ coords: away, keys: '[/MouseLeft]' });
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(false));
    await userEvent.click(label);
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
  });

  test('a disabled field, a disabled fieldset and the root disable the trigger', async () => {
    const field = reactive<Attrs>({ disabled: true });
    const fieldset = reactive<Attrs>({});
    const root = reactive<Attrs>({ name: 'letter', defaultValue: 'a' });
    const triggerProps = reactive({ focusableWhenDisabled: false });
    const { form } = await mountField({ field, fieldset, root, trigger: triggerProps });
    expect(trigger()).toBeDisabled();
    field.disabled = false;
    root.disabled = true;
    await settle();
    expect(trigger()).toBeDisabled();
    root.disabled = false;
    fieldset.disabled = true;
    await settle();
    expect(trigger()).toBeDisabled();
    expect(trigger()).not.toHaveAttribute('aria-disabled');
    triggerProps.focusableWhenDisabled = true;
    await settle();
    expect(trigger()).toBeDisabled();
    expect(trigger()).not.toHaveAttribute('aria-disabled');
    expect(new FormData(form).get('letter')).toBe(null);
    trigger().focus();
    expect(trigger()).not.toHaveFocus();
  });

  test('VUE-112: a disabled fieldset gives the form no value', async () => {
    const { form } = await mountField({
      noField: true,
      fieldset: { disabled: true },
      root: { name: 'l', defaultValue: 'a' },
    });
    await settle();
    expect(trigger()).toBeDisabled();
    expect([...new FormData(form)]).toEqual([]);
  });
});

describe('an item that leaves', () => {
  test('changes the value with no edit of the user, so the form keeps the error of the field', async () => {
    const updates: unknown[] = [];
    const show = reactive({ b: true });
    await mountField({
      vaseForm: true,
      form: { errors: { letter: 'Taken.' }, 'onUpdate:errors': (e: unknown) => updates.push(e) },
      field: { name: 'letter' },
      root: { defaultValue: 'b\nline' },
      show,
    });
    trigger().focus();
    await waitFor(() => expect(byTestId('item-b')).not.toBe(null));
    show.b = false;
    await waitFor(() => expect(trigger()).toHaveTextContent(''));
    await settle();
    expect(updates).toEqual([]);
  });
});

describe('the fill', () => {
  test('selects the item whose form text, label or text is the text of the input, with no regard to case', async () => {
    const log: string[] = [];
    const { text } = await mountField({
      noField: true,
      root: {
        autocomplete: 'on',
        onValueChange: (v: string, d: { reason: string }) => log.push(`${v} ${d.reason}`),
      },
    });
    fill(text, 'A');
    await waitFor(() => expect(trigger()).toHaveTextContent('a'));
    expect(log).toEqual(['a none']);
    fill(text, 'zzz');
    await settle();
    expect(text.value).toBe('a');
  });

  test('a fill does nothing in a read-only select in a field, and the error of the form stays', async () => {
    const changes: unknown[] = [];
    const { text } = await mountField({
      vaseForm: true,
      form: { errors: { letter: 'Taken.' } },
      field: { name: 'letter' },
      root: {
        autocomplete: 'on',
        readonly: true,
        onValueChange: (value: unknown) => changes.push(value),
      },
    });
    expect(document.getElementById('error')).toHaveTextContent('Taken.');
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    fill(text, 'a');
    await settle();
    expect(changes).toEqual([]);
    expect(text.value).toBe('');
    expect(document.getElementById('error')).toHaveTextContent('Taken.');
  });

  test('a fill does nothing in a read-only select', async () => {
    const { text } = await mountField({
      noField: true,
      root: { autocomplete: 'on', readonly: true },
    });
    fill(text, 'a');
    await settle();
    expect(trigger()).toHaveTextContent('');
    expect(text.value).toBe('');
  });
});

describe('the reset', () => {
  test.each([
    { name: 'an uncontrolled select', value: { defaultValue: 'a' } },
    { name: 'a controlled select', value: { modelValue: 'a' } },
  ])(
    'BUG-6206: a native reset puts the first value back with update:modelValue only: $name',
    async ({ value }) => {
      const log: string[] = [];
      const root: Attrs = reactive({
        ...value,
        onValueChange: () => log.push('change'),
        'onUpdate:modelValue': (next: string) => {
          log.push(`update ${next}`);
          if ('modelValue' in root) root.modelValue = next;
        },
      });
      const { form } = await mountField({ root });
      await pick('b');
      expect(trigger()).toHaveTextContent('b');
      log.length = 0;
      form.reset();
      await waitFor(() => expect(log).toEqual(['update a']));
      expect(trigger()).toHaveTextContent('a');
    },
  );

  test('a reset gives the defaultValue of the reset, after a change of it, and the field is not dirty', async () => {
    const log: string[] = [];
    const root: Attrs = reactive({
      defaultValue: 'a',
      'onUpdate:modelValue': (next: string) => log.push(`update ${next}`),
    });
    const { form, field } = await mountField({ root });
    root.defaultValue = 'b';
    await nextTick();
    expect(trigger()).toHaveTextContent('a');
    form.reset();
    await waitFor(() => expect(log).toEqual(['update b']));
    expect(trigger()).toHaveTextContent('b');
    expect(field).not.toHaveAttribute('data-dirty');
  });

  test('VUE-21: a reset clears the error of the field', async () => {
    const { form, field } = await mountField({
      field: { validationMode: 'change' },
      root: { required: true, defaultValue: 'a' },
    });
    await pick('b');
    form.reset();
    await waitFor(() => expect(trigger()).toHaveTextContent('a'));
    expect(field).not.toHaveAttribute('data-invalid');
    expect(field).not.toHaveAttribute('data-dirty');
  });
});

describe('Select.Label', () => {
  test('a click gives the trigger the focus and opens nothing', async () => {
    mount(SelectParts, { label: {} });
    await nextTick();
    await userEvent.click(byTestId('label'));
    expect(document.activeElement).toBe(trigger());
    expect(byTestId('popup')).not.toBe(null);
    expect(shown(byTestId('popup'))).toBe(false);
  });
});

describe('the fill of the browser', () => {
  test('a multiple select changes no value', async () => {
    const changes: unknown[] = [];
    const { text } = await mountField({
      noField: true,
      root: {
        multiple: true,
        name: 'letter',
        autocomplete: 'on',
        onValueChange: (value: unknown) => changes.push(value),
      },
    });
    fill(text, 'a');
    await settle();
    expect(changes).toEqual([]);
  });

  test.each([{ disabled: true }, { readonly: true }])(
    'a select with $0 changes no value, in a field and with no field',
    async (lock) => {
      const changes: unknown[] = [];
      const root = {
        ...lock,
        name: 'letter',
        autocomplete: 'on',
        onValueChange: (value: unknown) => changes.push(value),
      };
      for (const noField of [false, true]) {
        const { text, unmount } = await mountField({ noField, root });
        fill(text, 'a');
        await settle();
        expect(changes).toEqual([]);
        expect(text.value).toBe('');
        unmount();
      }
    },
  );

  test('the focus of the text input goes to the trigger; the text input has `autocomplete`', async () => {
    const { text } = await mountField({
      noField: true,
      root: { name: 'country', autocomplete: 'country' },
    });
    expect(text).toHaveAttribute('autocomplete', 'country');
    expect(text).not.toHaveAttribute('name');
    text.focus();
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  test('an object value matches by its form text or by its label', async () => {
    const countries = [
      { value: { code: 'US', name: 'United States' }, text: 'United States' },
      { value: { code: 'CA', name: 'Canada' }, text: 'Canada' },
    ];
    const { text } = await mountField({
      noField: true,
      items: countries,
      root: {
        name: 'country',
        autocomplete: 'country',
        itemToStringValue: (value: { code: string }) => value.code,
        itemToStringLabel: (value: { name: string }) => value.name,
      },
    });
    fill(text, 'CA');
    await waitFor(() => expect(trigger()).toHaveTextContent('Canada'));
    fill(text, 'United States');
    await waitFor(() => expect(trigger()).toHaveTextContent('United States'));
  });

  test.each([
    {
      name: 'the text of an item, with no regard to case',
      items: [
        { value: 'us', text: 'United States' },
        { value: 'ca', text: 'Canada' },
      ],
      filled: 'canada',
      selected: 'item-1',
    },
    {
      name: 'the form text before the text of an earlier item',
      items: [
        { value: 'CA', text: 'US' },
        { value: 'US', text: 'United States' },
      ],
      filled: 'US',
      selected: 'item-1',
    },
    {
      name: 'the text of an item after an item with no text',
      items: [
        { value: 'US', text: '' },
        { value: 'CA', text: 'Canada' },
      ],
      filled: 'Canada',
      selected: 'item-1',
    },
  ])('matches $name', async ({ items, filled, selected }) => {
    const { text } = await mountField({
      noField: true,
      items,
      root: { name: 'country', autocomplete: 'country' },
    });
    fill(text, filled);
    await settle();
    await userEvent.click(trigger());
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    expect(byTestId(selected)).toHaveAttribute('aria-selected', 'true');
    expect(byTestId('popup').querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
  });

  test('a fill makes the field dirty and validates in change mode', async () => {
    const seen: unknown[] = [];
    const { field, text } = await mountField({
      field: { validationMode: 'change', validate: (value: unknown) => void seen.push(value) },
      root: { autocomplete: 'on' },
    });
    expect(field).not.toHaveAttribute('data-dirty');
    fill(text, 'a');
    await waitFor(() => expect(seen.at(-1)).toBe('a'));
    expect(field).toHaveAttribute('data-dirty');
  });

  test('a fill that a listener cancels leaves the field and the error of the form', async () => {
    await mountField({
      vaseForm: true,
      form: { errors: { letter: 'Taken.' } },
      field: { name: 'letter' },
      root: { onValueChange: (_: unknown, details: { cancel(): void }) => details.cancel() },
    });
    const field = document.querySelector<HTMLElement>('fieldset > div')!;
    const text = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]')!;
    fill(text, 'a');
    await settle();
    expect(trigger()).toHaveTextContent('');
    expect(field).not.toHaveAttribute('data-dirty');
    expect(document.getElementById('error')).toHaveTextContent('Taken.');
  });
});

describe('dirty and filled', () => {
  test('a multiple select is dirty until its values are the first values again, in their order', async () => {
    const { field } = await mountField({
      root: { multiple: true, defaultValue: ['a'], defaultOpen: true },
    });
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    expect(field).not.toHaveAttribute('data-dirty');
    await userEvent.click(byTestId('item-b'));
    await waitFor(() => expect(field).toHaveAttribute('data-dirty'));
    await userEvent.click(byTestId('item-b'));
    await waitFor(() => expect(field).not.toHaveAttribute('data-dirty'));
    await userEvent.click(byTestId('item-b'));
    await userEvent.click(byTestId('item-a'));
    await userEvent.click(byTestId('item-a'));
    await waitFor(() => expect(trigger()).toHaveTextContent('b'));
    expect(field).toHaveAttribute('data-dirty');
  });

  test('a multiple select compares with `isItemEqualToValue`, which never gets the array', async () => {
    const calls: unknown[][] = [];
    const { field } = await mountField({
      items: [
        { value: { id: 1 }, text: 'One' },
        { value: { id: 2 }, text: 'Two' },
      ],
      root: {
        multiple: true,
        defaultValue: [{ id: 1 }],
        defaultOpen: true,
        isItemEqualToValue: (a: { id: number }, b: { id: number }) => {
          calls.push([a, b]);
          return a.id === b.id;
        },
      },
    });
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    expect(byTestId('item-0')).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(byTestId('item-0'));
    await waitFor(() => expect(field).toHaveAttribute('data-dirty'));
    await userEvent.click(byTestId('item-0'));
    await waitFor(() => expect(field).not.toHaveAttribute('data-dirty'));
    expect(calls.flat().some((argument) => Array.isArray(argument))).toBe(false);
  });

  test('`data-dirty` goes when a pick gives an object that `isItemEqualToValue` finds equal to the first value', async () => {
    const { field } = await mountField({
      items: [
        { value: { id: 1 }, text: 'One' },
        { value: { id: 2 }, text: 'Two' },
      ],
      root: {
        defaultValue: { id: 1 },
        isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
      },
    });
    await pick('1');
    await waitFor(() => expect(field).toHaveAttribute('data-dirty'));
    await pick('0');
    await waitFor(() => expect(field).not.toHaveAttribute('data-dirty'));
  });

  test('`data-dirty` goes when a pick gives the object whose reactive proxy is the first value, and a reset then gives no update', async () => {
    const items = [
      { value: { id: 1 }, text: 'One' },
      { value: { id: 2 }, text: 'Two' },
    ];
    const updates: unknown[] = [];
    const { field, form } = await mountField({
      items,
      root: {
        defaultValue: reactive(items[0]!.value),
        'onUpdate:modelValue': (value: unknown) => updates.push(value),
      },
    });
    await pick('1');
    await waitFor(() => expect(field).toHaveAttribute('data-dirty'));
    await pick('0');
    await waitFor(() => expect(field).not.toHaveAttribute('data-dirty'));
    form.reset();
    await settle();
    expect(updates).toEqual([items[1]!.value, items[0]!.value]);
  });

  test('a default value is filled; a value whose form text is empty is not filled', async () => {
    const root = reactive<Attrs>({ defaultValue: 'a' });
    const first = await mountField({ root });
    expect(first.field).toHaveAttribute('data-filled');
    expect(trigger()).toHaveAttribute('data-filled');
    first.unmount();
    const second = await mountField({ root: { modelValue: '' } });
    expect(second.field).not.toHaveAttribute('data-filled');
    second.unmount();
    const third = await mountField({
      root: { defaultValue: { id: '' }, itemToStringValue: (value: { id: string }) => value.id },
    });
    expect(third.field).not.toHaveAttribute('data-filled');
  });

  test.each([{ defaultValue: undefined }, { defaultValue: [] }])(
    'a multiple select with the default value $defaultValue is filled only while it has a value',
    async ({ defaultValue }) => {
      const { field } = await mountField({ root: { multiple: true, defaultValue } });
      expect(field).not.toHaveAttribute('data-filled');
      await userEvent.click(trigger());
      await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
      await userEvent.click(byTestId('item-a'));
      await waitFor(() => expect(field).toHaveAttribute('data-filled'));
      await userEvent.click(byTestId('item-a'));
      await waitFor(() => expect(field).not.toHaveAttribute('data-filled'));
    },
  );
});

describe('the form data and the ids', () => {
  test('`itemToStringValue` gives the text of each value of a multiple select, never of the array', async () => {
    const seen: unknown[] = [];
    const { form } = await mountField({
      noField: true,
      root: {
        name: 'country',
        multiple: true,
        defaultValue: [{ code: 'US' }, { code: 'CA' }],
        itemToStringValue: (value: { code: string }) => {
          seen.push(value);
          return value.code;
        },
      },
    });
    expect([...new FormData(form)]).toEqual([
      ['country', 'US'],
      ['country', 'CA'],
    ]);
    expect(seen.some((value) => Array.isArray(value))).toBe(false);
  });

  test('a multiple select with no value gives no entry, and its text input is empty', async () => {
    const { form, text } = await mountField({
      noField: true,
      root: { name: 'country', multiple: true },
    });
    expect([...new FormData(form)]).toEqual([]);
    expect(text.value).toBe('');
  });

  test('the name of the field names the hidden inputs', async () => {
    const { form } = await mountField({ field: { name: 'letter' }, root: { defaultValue: 'a' } });
    expect([...new FormData(form)]).toEqual([['letter', 'a']]);
  });

  test('`form` gives the values to another form', async () => {
    const outside = document.body.appendChild(document.createElement('form'));
    outside.id = 'outside-form';
    try {
      const root = reactive<Attrs>({ name: 'country', form: 'outside-form', defaultValue: 'a' });
      const { form, unmount } = await mountField({ noField: true, root });
      expect([...new FormData(outside)]).toEqual([['country', 'a']]);
      expect([...new FormData(form)]).toEqual([]);
      unmount();
      await mountField({
        noField: true,
        root: { ...root, multiple: true, defaultValue: ['a', 'b\nline'] },
      });
      expect([...new FormData(outside)]).toEqual([
        ['country', 'a'],
        ['country', 'b\nline'],
      ]);
    } finally {
      outside.remove();
    }
  });

  test('the `id` of the root is the id of the trigger; Field.Label names it, also for an `id` of the trigger', async () => {
    const first = await mountField({ root: { id: 'test-id' } });
    expect(trigger().id).toBe('test-id');
    expect(first.label.htmlFor).toBe('test-id');
    expect(first.text.id).toBe('test-id-hidden-input');
    first.unmount();
    const { label } = await mountField({ trigger: { id: 'x-id' } });
    expect(trigger().id).toBe('x-id');
    expect(label.htmlFor).toBe('x-id');
    await userEvent.click(label);
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
  });

  test('Select.Label follows a new `id` of the root; with no label, the trigger names none', async () => {
    const root = reactive<Attrs>({ id: 'first' });
    const { unmount } = mount(SelectParts, { root, label: {} });
    await nextTick();
    const label = byTestId('label');
    expect(trigger().id).toBe('first');
    expect(trigger()).toHaveAttribute('aria-labelledby', label.id);
    root.id = 'second';
    await nextTick();
    expect(trigger().id).toBe('second');
    expect(trigger()).toHaveAttribute('aria-labelledby', label.id);
    unmount();
    mount(SelectParts, { trigger: { 'aria-label': 'Font' } });
    await nextTick();
    expect(trigger()).not.toHaveAttribute('aria-labelledby');
  });

  test.each([
    { name: 'a name', root: { name: 'letter' } },
    { name: 'autocomplete', root: { autocomplete: 'country' } },
    { name: 'required', root: { required: true } },
  ])('the text input is a text input with $name', async ({ root }) => {
    mount(SelectParts, { root });
    await nextTick();
    expect(byTestId('root').querySelector('input[aria-hidden="true"]')).toHaveAttribute(
      'type',
      'text',
    );
  });

  test('the text input is a text input in a field, and has a box of 1 px for the message of the browser', async () => {
    const { text } = await mountField({ root: { required: true } });
    expect(text).toHaveAttribute('type', 'text');
    const box = text.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([1, 1]);
  });
});

describe('the validation of the field', () => {
  test('a submit shows the error of the browser; a pick validates again at once', async () => {
    const { field } = await mountField({ vaseForm: true, root: { required: true } });
    await userEvent.click(document.getElementById('submit-button')!);
    await waitFor(() => expect(field).toHaveAttribute('data-invalid'));
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById('error')!.textContent).not.toBe('');
    await pick('a');
    await waitFor(() => expect(field).not.toHaveAttribute('data-invalid'));
    expect(trigger()).not.toHaveAttribute('aria-invalid');
  });

  test('a pick removes an error of the form', async () => {
    const form: Attrs = reactive({
      errors: { letter: 'Taken.' },
      'onUpdate:errors': (errors: unknown) => (form.errors = errors),
    });
    await mountField({ vaseForm: true, form, field: { name: 'letter' } });
    expect(document.getElementById('error')).toHaveTextContent('Taken.');
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    await pick('a');
    await waitFor(() => expect(document.getElementById('error')).toBe(null));
    expect(trigger()).not.toHaveAttribute('aria-invalid');
  });

  test('`validate` in blur mode runs at the leave and gets the value, not its form text', async () => {
    const seen: unknown[] = [];
    const { field } = await mountField({
      items: [{ value: { code: 'US' }, text: 'United States' }],
      field: {
        validationMode: 'blur',
        validate: (value: unknown) => {
          seen.push(value);
          return 'error';
        },
      },
      root: {
        defaultValue: { code: 'US' },
        itemToStringValue: (value: { code: string }) => value.code,
      },
    });
    trigger().focus();
    await leave(trigger());
    await waitFor(() => expect(field).toHaveAttribute('data-invalid'));
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(seen).toEqual([{ code: 'US' }]);
  });

  test('a Tab out of the popup validates once in blur mode', async () => {
    const seen: unknown[] = [];
    await mountField({
      field: {
        validationMode: 'blur',
        validate: (value: unknown) => {
          seen.push(value);
          return 'error';
        },
      },
    });
    await userEvent.click(trigger());
    await waitFor(() => expect(document.activeElement).toBe(byTestId('popup')));
    await userEvent.keyboard('{Tab}');
    await waitFor(() => expect(trigger()).toHaveAttribute('aria-invalid', 'true'));
    expect(seen).toEqual([null]);
  });

  test('in submit mode, the field shows no error before a submit, and validates each pick after it', async () => {
    const { field } = await mountField({
      vaseForm: true,
      field: { validate: (value: unknown) => (value === 'b\nline' ? 'error' : null) },
      root: { required: true },
    });
    await userEvent.click(trigger());
    await waitFor(() => expect(shown(byTestId('popup'))).toBe(true));
    await userEvent.keyboard('{Escape}');
    expect(field).not.toHaveAttribute('data-invalid');
    await userEvent.click(document.getElementById('submit-button')!);
    await waitFor(() => expect(trigger()).toHaveAttribute('aria-invalid', 'true'));
    await pick('a');
    await waitFor(() => expect(trigger()).not.toHaveAttribute('aria-invalid'));
    await pick('b');
    await waitFor(() => expect(trigger()).toHaveAttribute('aria-invalid', 'true'));
    await pick('a');
    await waitFor(() => expect(trigger()).not.toHaveAttribute('aria-invalid'));
  });

  test('in change mode, a pick and a value of the parent validate', async () => {
    const seen: unknown[] = [];
    const root = reactive<Attrs>({ modelValue: 'a' });
    await mountField({
      field: {
        validationMode: 'change',
        validate: (value: unknown) => {
          seen.push(value);
          return value === 'b\nline' ? 'error' : null;
        },
      },
      root,
    });
    root.modelValue = 'b\nline';
    await waitFor(() => expect(trigger()).toHaveAttribute('aria-invalid', 'true'));
    expect(seen.at(-1)).toBe('b\nline');
    root.modelValue = 'a';
    root['onUpdate:modelValue'] = (value: unknown) => (root.modelValue = value);
    await waitFor(() => expect(trigger()).not.toHaveAttribute('aria-invalid'));
    await pick('b');
    await waitFor(() => expect(trigger()).toHaveAttribute('aria-invalid', 'true'));
  });
});
