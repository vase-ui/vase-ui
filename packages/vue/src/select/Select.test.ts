import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive, shallowReactive, watch, watchPostEffect } from 'vue';
import type {
  SelectRootChangeEventDetails,
  SelectRootHighlightEventDetails,
  SelectRootOpenChangeEventDetails,
} from '@vase-ui/vue/select';
import { finishAnimations, nextEvent } from '../../test/animation';
import SelectArrowsInTransition from '../../test/fixtures/SelectArrowsInTransition.vue';
import SelectInField from '../../test/fixtures/SelectInField.vue';
import SelectInPopover from '../../test/fixtures/SelectInPopover.vue';
import SelectInTransition from '../../test/fixtures/SelectInTransition.vue';
import SelectParts from '../../test/fixtures/SelectParts.vue';
import SelectPopupElement from '../../test/fixtures/SelectPopupElement.vue';
import { isScrollLocked } from '../../test/fixtures/scrollDocument';
import { firePointer, holdPress, touchDrag } from '../../test/pointer';
import { mount, mountError, settle } from '../../test/render';
import { scaleOrigin } from '../../test/scaleOrigin';
import { takeReportedMessages } from '../../test/reportedMessages';
import { wait, waitSingleFrame } from '../../test/wait';
import { waitFor } from '../../test/waitFor';
import { existingByTestId as byTestId, centerOf } from '../../test/page';

type Props = Record<string, unknown>;

const trigger = () => byTestId('trigger');
const popup = () => byTestId('popup');
const item = (value: string) => byTestId(`item-${value}`);
const valueText = () => byTestId('value').textContent;

/** A popup that covers the trigger: the trigger has the room for it above and below. */
const aligned = { positioner: {}, trigger: { style: 'margin-top: 200px' } };

async function mountSelect(setup: Props = {}) {
  const result = mount(SelectParts, setup);
  await nextTick();
  return result;
}

const shown = (element: HTMLElement | null) => !!element?.checkVisibility();

async function opened() {
  await waitFor(() => expect(shown(popup())).toBe(true));
  await waitFor(() => expect(byTestId('positioner').style.opacity).toBe(''));
  return popup();
}

async function closed() {
  await waitFor(() => expect(shown(popup())).toBe(false));
}

async function focused(element: () => Element | null) {
  await waitFor(() => expect(document.activeElement).toBe(element()));
}

/** Presses the main button of the real mouse at `from`, and releases it at `to`. */
async function pressAndRelease(from: { x: number; y: number }, to: { x: number; y: number }) {
  await userEvent.pointer({ coords: from, keys: '[MouseLeft>]' });
  await userEvent.pointer({ coords: to });
  await userEvent.pointer({ coords: to, keys: '[/MouseLeft]' });
}

/** Props of a root that write each event in `log`. */
function rootEvents(log: string[], props: Props = {}) {
  return reactive<Props>({
    ...props,
    onValueChange: (value: unknown, details: SelectRootChangeEventDetails) =>
      log.push(`valueChange ${JSON.stringify(value)} ${details.reason}`),
    'onUpdate:modelValue': (value: unknown) => log.push(`update ${JSON.stringify(value)}`),
    onOpenChange: (open: boolean, details: SelectRootOpenChangeEventDetails) =>
      log.push(`openChange ${open} ${details.reason}`),
    'onUpdate:open': (open: boolean) => log.push(`update:open ${open}`),
  });
}

describe('the parts', () => {
  test('render their elements and roles; a template ref has element, inputElement and close()', async () => {
    const { exposed } = await mountSelect({
      label: {},
      list: {},
      arrow: {},
      root: { defaultOpen: true, defaultValue: 'banana', name: 'fruit' },
    });
    await opened();
    const root = byTestId('root');
    expect(root.localName).toBe('div');
    expect(exposed.root.element).toBe(root);
    expect(exposed.root.inputElement).toBe(root.querySelector('input[aria-hidden="true"]'));
    expect(root.lastElementChild).toHaveAttribute('type', 'hidden');
    expect(trigger().localName).toBe('button');
    expect(trigger()).toHaveAttribute('type', 'button');
    expect(trigger()).toHaveAttribute('role', 'combobox');
    expect(trigger()).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', byTestId('list').id);
    expect(trigger()).toHaveAttribute('aria-labelledby', byTestId('label').id);
    expect(byTestId('value').localName).toBe('span');
    expect(popup()).toHaveAttribute('role', 'presentation');
    expect(byTestId('list')).toHaveAttribute('role', 'listbox');
    expect(item('banana')).toHaveAttribute('role', 'option');
    expect(item('banana')).toHaveAttribute('aria-selected', 'true');
    expect(item('apple')).toHaveAttribute('aria-selected', 'false');
    expect(byTestId('arrow')).toHaveAttribute('aria-hidden', 'true');
    expect(byTestId('positioner').parentElement).toBe(document.body);
    exposed.root.close();
    await closed();
  });

  test('the popup is the listbox with no Select.List', async () => {
    await mountSelect({ root: { defaultOpen: true, multiple: true, readonly: true } });
    await opened();
    expect(popup()).toHaveAttribute('role', 'listbox');
    expect(popup()).toHaveAttribute('aria-multiselectable', 'true');
    expect(popup()).toHaveAttribute('aria-readonly', 'true');
    expect(trigger()).toHaveAttribute('aria-controls', popup().id);
    expect(trigger()).toHaveAttribute('aria-readonly', 'true');
  });

  test('VUE-73: aria-controls of the open trigger follows the id of the popup', async () => {
    const popupProps = reactive<Props>({ id: 'first' });
    await mountSelect({ popup: popupProps });
    expect(trigger()).not.toHaveAttribute('aria-controls');
    await userEvent.click(trigger());
    await opened();
    expect(trigger()).toHaveAttribute('aria-controls', 'first');
    popupProps.id = 'second';
    await nextTick();
    expect(trigger()).toHaveAttribute('aria-controls', 'second');
  });

  test('a Select.List that leaves gives the listbox back to the popup, and the trigger names no popup that leaves', async () => {
    const show = reactive({ list: true, popup: true });
    await mountSelect({ list: {}, show, root: { defaultOpen: true } });
    await opened();
    expect(trigger()).toHaveAttribute('aria-controls', byTestId('list').id);
    show.list = false;
    await nextTick();
    expect(popup()).toHaveAttribute('role', 'listbox');
    expect(trigger()).toHaveAttribute('aria-controls', popup().id);
    show.popup = false;
    await nextTick();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(document.querySelectorAll('span[tabindex="0"][aria-hidden="true"]')).toHaveLength(0);
  });

  test('the separator has the role `presentation` and its orientation in `data-orientation`', async () => {
    const separator = reactive<Props>({});
    await mountSelect({ root: { defaultOpen: true }, separator });
    await opened();
    expect(byTestId('separator')).toHaveAttribute('role', 'presentation');
    expect(byTestId('separator')).toHaveAttribute('data-orientation', 'horizontal');
    expect(byTestId('separator')).not.toHaveAttribute('aria-orientation');
    separator.orientation = 'vertical';
    await nextTick();
    expect(byTestId('separator')).toHaveAttribute('data-orientation', 'vertical');
  });

  test('render the tag of `as`', async () => {
    await mountSelect({ root: { as: 'section' }, trigger: { as: 'span' }, value: { as: 'b' } });
    expect(byTestId('root').localName).toBe('section');
    expect(trigger().localName).toBe('span');
    expect(trigger()).toHaveAttribute('role', 'combobox');
    expect(trigger()).toHaveAttribute('tabindex', '0');
    expect(byTestId('value').localName).toBe('b');
  });

  test('a part with no root throws an error that names it', () => {
    expect(String(mountError(SelectInTransition, { noRoot: true }))).toContain(
      '<Select.Trigger> must be inside <Select.Root>',
    );
    // After the error, Vapor renders the part with no setup, and warns about each binding.
    takeReportedMessages();
  });
});

describe('VUE-95: the content stays', () => {
  test('the portal renders nothing until the trigger gets the focus; then the closed popup stays, hidden and inert, with no tab stop', async () => {
    await mountSelect();
    expect(popup()).toBe(null);
    trigger().focus();
    await waitFor(() => expect(popup()).not.toBe(null));
    expect(shown(popup())).toBe(false);
    expect(popup()).toHaveAttribute('inert');
    expect(popup()).not.toHaveAttribute('hidden');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(document.getElementById('after'));
  });

  test('a key on a trigger that never had a popup selects the next item whose text starts with it', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    trigger().focus();
    await userEvent.keyboard('b');
    expect(valueText()).toBe('banana');
    expect(log).toEqual(['valueChange "banana" none', 'update "banana"']);
    expect(shown(popup())).toBe(false);
  });

  test('the popup element and the items stay the same elements after a close', async () => {
    await mountSelect();
    await userEvent.click(trigger());
    const first = await opened();
    const apple = item('apple');
    await userEvent.keyboard('{Escape}');
    await closed();
    await userEvent.click(trigger());
    expect(await opened()).toBe(first);
    expect(item('apple')).toBe(apple);
  });
});

describe('animation', () => {
  test('a <Transition> around the popup runs the enter and the leave, with one after-enter and one after-leave for each open and close', async () => {
    const log: string[] = [];
    mount(SelectInTransition, { log: { add: (entry: string) => log.push(entry) } });
    await nextTick();
    // The first open by a mouse press mounts the content: the button has no focus at `pointerdown`.
    await userEvent.click(byTestId('trigger'));
    await waitFor(() => expect(log).toEqual(['before-enter', 'after-enter']));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(log).toContain('after-leave'));
    expect(shown(popup())).toBe(false);
    await userEvent.click(byTestId('trigger'));
    await waitFor(() =>
      expect(log).toEqual([
        'before-enter',
        'after-enter',
        'before-leave',
        'after-leave',
        'before-enter',
        'after-enter',
      ]),
    );
  });

  test('defaultOpen has the enter', async () => {
    const log: string[] = [];
    mount(SelectInTransition, {
      root: { defaultOpen: true },
      log: { add: (entry: string) => log.push(entry) },
    });
    await waitFor(() => expect(log).toEqual(['before-enter', 'after-enter']));
  });

  test('a <Transition> around the backdrop runs its enter and its leave; the closed backdrop is hidden and inert, and a press on it closes the popup', async () => {
    const log: string[] = [];
    mount(SelectInTransition, { backdrop: true, log: { add: (entry: string) => log.push(entry) } });
    await nextTick();
    await userEvent.click(byTestId('trigger'));
    await waitFor(() => expect(log).toContain('backdrop after-enter'));
    const backdrop = byTestId('backdrop');
    expect(backdrop).toHaveAttribute('role', 'presentation');
    expect(backdrop).not.toHaveAttribute('inert');
    expect(document.elementFromPoint(2, 2)).toBe(backdrop);
    await userEvent.pointer({ coords: { x: 2, y: 2 }, keys: '[MouseLeft]' });
    await waitFor(() => expect(log).toContain('backdrop after-leave'));
    expect(shown(backdrop)).toBe(false);
    expect(backdrop).toHaveAttribute('inert');
    await closed();
  });

  test('a popup with display: flex from a class does not show while closed', async () => {
    mount(SelectInTransition, { popup: { class: 'flex' } });
    byTestId('trigger').focus();
    await waitFor(() => expect(popup()).not.toBe(null));
    expect(getComputedStyle(popup()).display).toBe('none');
  });
});

describe('the value', () => {
  test('a press of an item selects it and closes the popup', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    await userEvent.click(trigger());
    await opened();
    await userEvent.click(item('cherry'));
    await closed();
    expect(log).toEqual([
      'openChange true trigger-press',
      'update:open true',
      'valueChange "cherry" item-press',
      'update "cherry"',
      'openChange false item-press',
      'update:open false',
    ]);
    expect(valueText()).toBe('cherry');
  });

  test('VUE-91: a press of the selected item emits no valueChange and closes the popup', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log, { defaultValue: 'banana', defaultOpen: true }) });
    await opened();
    await userEvent.click(item('banana'));
    await closed();
    expect(log).toEqual(['openChange false item-press', 'update:open false']);
  });

  test('a cancelled change keeps the value, and the popup still closes', async () => {
    await mountSelect({
      root: {
        defaultOpen: true,
        onValueChange: (_: unknown, d: SelectRootChangeEventDetails) => d.cancel(),
      },
    });
    await opened();
    await userEvent.click(item('apple'));
    await closed();
    expect(byTestId('value').textContent).toBe('');
  });

  test('a controlled root shows the value of the parent', async () => {
    const props = reactive<Props>({ modelValue: 'apple', defaultOpen: true });
    await mountSelect({ root: props });
    await opened();
    await userEvent.click(item('cherry'));
    expect(valueText()).toBe('apple');
    props.modelValue = 'banana';
    await nextTick();
    expect(valueText()).toBe('banana');
  });

  test('with multiple, a press adds or removes the value, and the popup stays open', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log, { multiple: true, defaultOpen: true }) });
    await opened();
    await userEvent.click(item('apple'));
    await userEvent.click(item('cherry'));
    await userEvent.click(item('apple'));
    expect(shown(popup())).toBe(true);
    expect(valueText()).toBe('cherry');
    expect(log.filter((entry) => entry.startsWith('update '))).toEqual([
      'update ["apple"]',
      'update ["apple","cherry"]',
      'update ["cherry"]',
    ]);
  });

  test('VUE-115: with multiple, a null model is the empty array, and the root stays controlled', async () => {
    const log: string[] = [];
    await mountSelect({
      root: rootEvents(log, { multiple: true, modelValue: null, defaultOpen: true }),
    });
    await opened();
    await userEvent.click(item('apple'));
    expect(log).toEqual(['valueChange ["apple"] item-press', 'update ["apple"]']);
    expect(valueText()).toBe('');
    expect(item('apple')).toHaveAttribute('aria-selected', 'false');
  });

  test.each([
    { name: 'disabled', root: { disabled: true } },
    { name: 'readonly', root: { readonly: true } },
  ])('a $name root that the parent holds open changes no value', async ({ root }) => {
    await mountSelect({ root: { ...root, open: true, defaultValue: 'apple' } });
    await opened();
    item('cherry').click();
    await nextTick();
    expect(valueText()).toBe('apple');
  });

  test('isItemEqualToValue selects an object value that is another object', async () => {
    await mountSelect({
      root: {
        defaultValue: { id: 2 },
        defaultOpen: true,
        isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
        itemToStringLabel: (value: { id: number }) => `#${value.id}`,
      },
      items: [
        { value: { id: 1 }, text: 'One' },
        { value: { id: 2 }, text: 'Two' },
      ],
    });
    await opened();
    expect(valueText()).toBe('#2');
    const items = popup().querySelectorAll('[role="option"]');
    expect(items[1]).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Select.Value', () => {
  test.each([
    {
      name: 'a record of items',
      root: { defaultValue: 'apple', items: { apple: 'Red apple' } },
      text: 'Red apple',
    },
    {
      name: 'an array of items',
      root: { defaultValue: 'apple', items: [{ value: 'apple', label: 'Green apple' }] },
      text: 'Green apple',
    },
    {
      name: 'groups of items',
      root: {
        defaultValue: 'apple',
        items: [{ items: [{ value: 'apple', label: 'In a group' }] }],
      },
      text: 'In a group',
    },
    {
      name: 'the label of an object',
      root: { defaultValue: { value: 1, label: 'One' } },
      text: 'One',
    },
    { name: 'the value as text', root: { defaultValue: 'plain' }, text: 'plain' },
    {
      name: 'labels of multiple',
      root: { multiple: true, defaultValue: ['a', 'b'] },
      text: 'a, b',
    },
    { name: 'the placeholder', root: {}, value: { placeholder: 'Pick' }, text: 'Pick' },
    {
      name: 'the label of null over the placeholder',
      root: { items: { null: 'None' } },
      value: { placeholder: 'Pick' },
      text: 'None',
    },
  ])('shows $name', async ({ root, value, text }) => {
    await mountSelect({ root, value });
    expect(valueText()).toBe(text);
  });

  test('a value with an empty form text is a placeholder', async () => {
    await mountSelect({ root: { defaultValue: { id: 1 }, itemToStringValue: () => '' } });
    expect(trigger()).toHaveAttribute('data-placeholder', '');
    expect(byTestId('value')).toHaveAttribute('data-placeholder', '');
  });

  test('VUE-52: follows a key that the parent adds in place to a reactive items record', async () => {
    const items = reactive<Record<string, string>>({});
    await mountSelect({ root: { defaultValue: 'kiwi', items } });
    expect(valueText()).toBe('kiwi');
    items.kiwi = 'Green kiwi';
    await nextTick();
    expect(valueText()).toBe('Green kiwi');
  });
});

describe('the trigger', () => {
  test('a mouse press opens the popup at pointerdown, and a second press closes it', async () => {
    await mountSelect();
    await userEvent.pointer({ coords: centerOf(trigger()), keys: '[MouseLeft>]' });
    await opened();
    expect(trigger()).toHaveAttribute('data-pressed', '');
    await userEvent.pointer({ coords: centerOf(trigger()), keys: '[/MouseLeft]' });
    expect(shown(popup())).toBe(true);
    await userEvent.click(trigger());
    await closed();
  });

  test.each([
    { key: '{ArrowDown}', first: 'apple' },
    { key: '{ArrowUp}', first: 'cherry' },
    { key: '{Enter}', first: 'apple' },
    { key: ' ', first: 'apple' },
  ])('$key opens the popup and highlights the first or the last item', async ({ key, first }) => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    trigger().focus();
    await userEvent.keyboard(key);
    await opened();
    await focused(() => item(first));
    expect(item(first)).toHaveAttribute('data-highlighted', '');
  });

  test('a disabled select does not open; a read-only one opens', async () => {
    const props = reactive<Props>({ disabled: true });
    await mountSelect({ root: props });
    expect(trigger()).toBeDisabled();
    props.disabled = false;
    props.readonly = true;
    await nextTick();
    await userEvent.click(trigger());
    await opened();
  });

  test('a disabled trigger with another tag leaves the tab order', async () => {
    await mountSelect({ trigger: { as: 'div', disabled: true } });
    expect(trigger()).toHaveAttribute('tabindex', '-1');
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
  });

  test('VUE-237: a disabled trigger with focusableWhenDisabled keeps its tab stop and ignores a press, its label, Enter, Space, an arrow key and a typed key', async () => {
    const log: string[] = [];
    const first = await mountSelect({
      label: {},
      root: rootEvents(log, { defaultValue: 'apple' }),
      trigger: { disabled: true, focusableWhenDisabled: true },
    });
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    expect(trigger()).not.toHaveAttribute('disabled');
    expect(trigger()).not.toHaveAttribute('focusablewhendisabled');
    document.getElementById('before')!.focus();
    await userEvent.keyboard('{Tab}');
    expect(trigger()).toHaveFocus();
    await userEvent.keyboard('{Enter} {ArrowDown}{ArrowUp}b');
    expect(trigger()).toHaveFocus();
    await userEvent.click(trigger(), { force: true });
    await userEvent.click(byTestId('label'));
    expect(trigger()).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(valueText()).toBe('apple');
    expect(log).toEqual([]);
    first.unmount();

    const custom = await mountSelect({
      root: rootEvents(log, { defaultValue: 'apple' }),
      trigger: { as: 'div', disabled: true, focusableWhenDisabled: true },
    });
    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    expect(trigger()).toHaveAttribute('tabindex', '0');
    expect(trigger()).not.toHaveAttribute('disabled');
    document.getElementById('before')!.focus();
    await userEvent.keyboard('{Tab}');
    expect(trigger()).toHaveFocus();
    await userEvent.keyboard('{Enter} {ArrowDown}{ArrowUp}b');
    await userEvent.click(trigger(), { force: true });
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(valueText()).toBe('apple');
    expect(log).toEqual([]);
    custom.unmount();

    await mountSelect({ trigger: { focusableWhenDisabled: true } });
    expect(trigger()).not.toHaveAttribute('aria-disabled');
    expect(trigger()).not.toHaveAttribute('disabled');
    await userEvent.click(trigger());
    await opened();
  });

  test('has the state attributes of the value and the side of the popup', async () => {
    await mountSelect({ root: { required: true } });
    expect(trigger()).toHaveAttribute('aria-required', 'true');
    expect(trigger()).toHaveAttribute('data-placeholder', '');
    expect(trigger()).not.toHaveAttribute('data-popup-side');
    await userEvent.click(trigger());
    await opened();
    expect(trigger()).toHaveAttribute('data-popup-side', 'bottom');
  });

  test('closes an aligned popup when the focus comes to the trigger', async () => {
    const log: string[] = [];
    await mountSelect({ ...aligned, root: rootEvents(log, { defaultValue: 'banana' }) });
    await userEvent.click(trigger());
    await opened();
    trigger().focus();
    await closed();
    expect(log.at(-2)).toBe('openChange false none');
  });
});

describe('keys on the closed trigger', () => {
  test('select the next item whose text starts with the typed text, and skip a disabled item', async () => {
    await mountSelect({
      items: [
        { value: 'apple', text: 'Apple' },
        { value: 'avocado', text: 'Avocado', disabled: true },
        { value: 'apricot', text: 'Apricot' },
        { value: 'banana', text: 'Banana' },
      ],
    });
    trigger().focus();
    await waitFor(() => expect(item('apple')).not.toBe(null));
    await userEvent.keyboard('a');
    expect(valueText()).toBe('apple');
    await userEvent.keyboard('a');
    expect(valueText()).toBe('apricot');
  });

  test('do nothing with multiple, in a read-only select, or for the value that it has', async () => {
    const log: string[] = [];
    const props = reactive<Props>({ ...rootEvents(log), multiple: true });
    await mountSelect({ root: props });
    trigger().focus();
    await userEvent.keyboard('b');
    props.multiple = false;
    props.readonly = true;
    await nextTick();
    await wait(800);
    await userEvent.keyboard('b');
    props.readonly = false;
    await nextTick();
    await wait(800);
    await userEvent.keyboard('b');
    expect(log).toEqual(['valueChange "banana" none', 'update "banana"']);
    await wait(800);
    await userEvent.keyboard('b');
    expect(log).toHaveLength(2);
  });
});

describe('press, drag, release', () => {
  test('VUE-68: a release within 8 px of the press does nothing', async () => {
    await mountSelect({ ...aligned, root: { defaultValue: 'banana' } });
    const point = centerOf(trigger());
    await userEvent.pointer({ coords: point, keys: '[MouseLeft>]' });
    await opened();
    // After 400 ms, a release on an item gives it a click.
    await wait(450);
    const to = { x: point.x + 6, y: point.y + 6 };
    await userEvent.pointer({ coords: to });
    await userEvent.pointer({ coords: to, keys: '[/MouseLeft]' });
    await wait(50);
    expect(shown(popup())).toBe(true);
    expect(valueText()).toBe('banana');
  });

  test('a release 9 px from the press on the selected item before 400 ms does nothing', async () => {
    await mountSelect({
      ...aligned,
      root: { defaultValue: 'banana' },
      popup: { style: 'line-height: 40px' },
    });
    let pressedAt = 0;
    trigger().addEventListener('pointerdown', (event) => (pressedAt = event.timeStamp));
    const { point } = await holdPress(trigger());
    await opened();
    const to = { x: point.x, y: point.y + 9 };
    await userEvent.pointer({ coords: to });
    const target = document.elementFromPoint(to.x, to.y)!;
    expect(target.closest('[role="option"]')).toBe(item('banana'));
    // A real release can come later than 400 ms on a busy machine.
    await firePointer.up(target, {
      pointerType: 'mouse',
      clientX: to.x,
      clientY: to.y,
      timeStamp: pressedAt + 399,
    });
    expect(shown(popup())).toBe(true);
  });

  test('a drag from the trigger to an item that is not selected selects it', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    await userEvent.pointer({ coords: centerOf(trigger()), keys: '[MouseLeft>]' });
    await opened();
    await userEvent.pointer({ coords: centerOf(item('banana')) });
    await userEvent.pointer({ coords: centerOf(item('banana')), keys: '[/MouseLeft]' });
    await closed();
    expect(valueText()).toBe('banana');
    expect(log).toContain('valueChange "banana" item-press');
  });

  test('a release 3 px outside the edge of the trigger, 50 px from the press, keeps the popup open', async () => {
    await mountSelect({ trigger: { style: 'width: 200px' } });
    const rect = trigger().getBoundingClientRect();
    await pressAndRelease(
      { x: rect.left + 60, y: rect.top + rect.height / 2 },
      { x: rect.left + 10, y: rect.top - 3 },
    );
    await opened();
    await wait(50);
    expect(shown(popup())).toBe(true);
  });

  test('a release on a pseudo-element of the trigger outside its box keeps the popup open, also under the element that blocks the page', async () => {
    const style = document.head.appendChild(document.createElement('style'));
    // The pseudo-element goes 40 px past the right edge of the trigger.
    style.textContent =
      '[data-testid="trigger"]::after { content: ""; position: absolute; left: 100%; top: 0; width: 40px; height: 100% }';
    onTestFinished(() => style.remove());
    await mountSelect({ trigger: { style: 'position: relative' } });
    const rect = trigger().getBoundingClientRect();
    const on = { x: rect.right + 30, y: rect.top + rect.height / 2 };
    expect(document.elementFromPoint(on.x, on.y)).toBe(trigger());
    await pressAndRelease(centerOf(trigger()), on);
    await opened();
    await wait(50);
    expect(shown(popup())).toBe(true);
  });

  test('a release after the trigger left the document gives no error', async () => {
    const show = reactive({ trigger: true });
    await mountSelect({ show });
    await userEvent.pointer({ coords: centerOf(trigger()), keys: '[MouseLeft>]' });
    await opened();
    show.trigger = false;
    await nextTick();
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', onError);
    onTestFinished(() => window.removeEventListener('error', onError));
    const outside = centerOf(document.getElementById('outside')!);
    await userEvent.pointer({ coords: outside });
    await userEvent.pointer({ coords: outside, keys: '[/MouseLeft]' });
    await wait(50);
    expect(errors).toEqual([]);
  });

  test('a release far from the trigger and the popup closes it with cancel-open', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    const outside = centerOf(document.getElementById('outside')!);
    await pressAndRelease(centerOf(trigger()), outside);
    await closed();
    expect(log).toContain('openChange false cancel-open');
  });

  test('a release outside after Escape and a new open with a key keeps the popup open', async () => {
    await mountSelect();
    const { release } = await holdPress(trigger());
    await opened();
    await userEvent.keyboard('{Escape}');
    await closed();
    await userEvent.keyboard('{ArrowDown}');
    await opened();
    const outside = centerOf(document.getElementById('outside')!);
    await userEvent.pointer({ coords: outside });
    await release(outside);
    await wait(50);
    expect(shown(popup())).toBe(true);
  });

  test('a release outside the view closes it with cancel-open', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    const { release } = await holdPress(trigger());
    await opened();
    const away = { x: innerWidth + 50, y: innerHeight / 2 };
    await userEvent.pointer({ coords: away });
    await release(away);
    await closed();
    expect(log).toContain('openChange false cancel-open');
  });

  test('VUE-84: a later press on the list element that ends on an item selects it', async () => {
    await mountSelect({ root: { defaultOpen: true }, popup: { style: 'padding: 20px' } });
    await opened();
    const rect = popup().getBoundingClientRect();
    await pressAndRelease({ x: rect.left + 5, y: rect.top + 5 }, centerOf(item('apricot')));
    await closed();
    expect(valueText()).toBe('apricot');
  });

  test.skipIf(server.browser !== 'chromium')(
    'a touch release on an item selects nothing',
    async () => {
      await mountSelect({ root: { defaultOpen: true } });
      await opened();
      await touchDrag(centerOf(item('apple')), centerOf(item('banana')), 4);
      expect(valueText()).toBe('');
    },
  );
});

test('the trigger is enabled when a post effect of the parent component sees the change', async () => {
  const root = shallowReactive<Props>({ disabled: true });
  await mountSelect({ root });
  expect(trigger()).toBeDisabled();
  const seen: boolean[] = [];
  const stop = watchPostEffect(() => {
    if (root.disabled) return;
    seen.push((trigger() as HTMLButtonElement).disabled);
    trigger().focus();
  });
  onTestFinished(stop);
  root.disabled = false;
  await nextTick();
  expect(seen).toEqual([false]);
  expect(document.activeElement).toBe(trigger());
});

describe('Select.Item', () => {
  test('gives its default slot the state: selected, highlighted and disabled', async () => {
    await mountSelect({
      root: { defaultValue: 'banana' },
      items: [
        { value: 'apple', text: 'Apple', disabled: true },
        { value: 'banana', text: 'Banana' },
      ],
    });
    const stateOf = (value: string) =>
      JSON.parse(item(value).querySelector('[data-state]')!.getAttribute('data-state')!);
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('banana'));
    expect(stateOf('banana')).toEqual({ selected: true, highlighted: true, disabled: false });
    expect(stateOf('apple')).toEqual({ selected: false, highlighted: false, disabled: true });
  });
});

describe('the open list', () => {
  test('the arrow keys, Home and End move the highlight and the focus; the ends stop', async () => {
    await mountSelect();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{ArrowUp}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{End}');
    await focused(() => item('cherry'));
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('cherry'));
    await userEvent.keyboard('{Home}{ArrowDown}');
    await focused(() => item('apricot'));
    expect(item('apricot')).toHaveAttribute('tabindex', '0');
    expect(item('apple')).toHaveAttribute('tabindex', '-1');
  });

  test.each([
    { name: 'no value', defaultValue: undefined, first: 'apple', text: '' },
    { name: 'a value', defaultValue: 'cherry', first: 'cherry', text: 'cherry' },
  ])(
    'VUE-229: a close ends the typed string, so a Space on the trigger opens the popup again, for a select with $name',
    async ({ defaultValue, first, text }) => {
      await mountSelect({ root: { defaultValue } });
      trigger().focus();
      await userEvent.keyboard('{ArrowDown}');
      await focused(() => item(first));
      await userEvent.keyboard('b');
      await focused(() => item('banana'));
      await userEvent.keyboard('{Escape}');
      await closed();
      await userEvent.keyboard(' ');
      await opened();
      expect(valueText()).toBe(text);
    },
  );

  test('the typeahead highlights the item whose text starts with the typed text, and Space is a character while typing', async () => {
    await mountSelect({
      items: [
        { value: 'a', text: 'Apple' },
        { value: 'b', text: 'Blue sky' },
        { value: 'c', text: 'Blueberry' },
      ],
    });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('a'));
    await userEvent.keyboard('blue s');
    await focused(() => item('b'));
    expect(shown(popup())).toBe(true);
    expect(valueText()).toBe('');
  });

  test.each(['{ArrowDown}', '{ArrowUp}'])(
    '%s opens the popup and highlights the first or the last item that is not disabled; Enter and Space select the highlighted item, and a disabled item keeps the focus and selects nothing',
    async (key) => {
      await mountSelect({
        items: [
          { value: 'a', text: 'A', disabled: true },
          { value: 'b', text: 'B' },
          { value: 'c', text: 'C', disabled: true },
        ],
      });
      trigger().focus();
      await userEvent.keyboard(key);
      await focused(() => item('b'));
      await userEvent.keyboard(key === '{ArrowDown}' ? '{ArrowUp}' : '{ArrowDown}');
      const disabled = key === '{ArrowDown}' ? 'a' : 'c';
      await focused(() => item(disabled));
      expect(item(disabled)).toHaveAttribute('aria-disabled', 'true');
      await userEvent.keyboard('{Enter}');
      expect(shown(popup())).toBe(true);
      await userEvent.keyboard(key === '{ArrowDown}' ? '{ArrowDown} ' : '{ArrowUp} ');
      await closed();
      expect(valueText()).toBe('b');
    },
  );

  test('an item loses the highlight when the trigger of the open popup takes the focus', async () => {
    await mountSelect();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    trigger().focus();
    await nextTick();
    expect(document.querySelector('[data-highlighted]')).toBe(null);
    expect(shown(popup())).toBe(true);
  });

  test('a pointer move highlights the item under it; with highlightItemOnHover false it highlights nothing', async () => {
    const props = reactive<Props>({ defaultOpen: true });
    await mountSelect({ root: props });
    await opened();
    await userEvent.hover(item('banana'));
    await focused(() => item('banana'));
    expect(item('banana')).toHaveAttribute('data-highlighted', '');
    props.highlightItemOnHover = false;
    await nextTick();
    await userEvent.hover(item('cherry'));
    expect(item('cherry')).not.toHaveAttribute('data-highlighted');
  });

  test('the keys move the highlight while the list scrolls under a pointer that rests', async () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      value: `i${index}`,
      text: `Item ${index}`,
    }));
    await mountSelect({ items, popup: { style: 'max-height: 120px; overflow-y: auto' } });
    await userEvent.click(trigger());
    await opened();
    await userEvent.hover(item('i1'));
    await focused(() => item('i1'));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    await focused(() => item('i7'));
    await wait(100);
    expect(document.activeElement).toBe(item('i7'));
    expect(popup().scrollTop).toBeGreaterThan(0);
  });

  test('a key on the trigger of an open popup is a key of the list', async () => {
    await mountSelect();
    await userEvent.click(trigger());
    await opened();
    trigger().focus();
    await userEvent.keyboard('b');
    await focused(() => item('banana'));
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
  });

  test('Tab closes the popup, and the focus goes to the next tab stop after the trigger', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log) });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{Tab}');
    await closed();
    expect(document.activeElement).toBe(document.getElementById('after'));
    expect(log).toContain('openChange false focus-out');
  });

  test('Shift+Tab closes the popup, and the focus goes to the trigger', async () => {
    await mountSelect();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await closed();
    expect(document.activeElement).toBe(trigger());
  });

  test('Shift+Tab during the leave after Escape goes to the element before the trigger', async () => {
    const before = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => before.remove());
    mount(SelectInTransition, { popup: { style: 'transition-duration: 100s' } });
    await nextTick();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => popup().querySelector('[role="option"]'));
    await finishAnimations(popup());
    await userEvent.keyboard('{Escape}{Shift>}{Tab}{/Shift}');
    expect(popup()).toHaveClass('pop-leave-active');
    expect(document.activeElement).toBe(before);
    await finishAnimations(popup());
    await closed();
    expect(document.activeElement).toBe(before);
  });

  test('Escape closes the popup and the focus goes back to the trigger', async () => {
    await mountSelect();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(document.activeElement).toBe(trigger());
  });

  test('the list element takes the focus when the focused item leaves', async () => {
    const items = reactive([
      { value: 'a', text: 'A' },
      { value: 'b', text: 'B' },
    ]);
    await mountSelect({ items });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await focused(() => item('b'));
    items.pop();
    await focused(() => popup());
    await userEvent.keyboard('{ArrowUp}');
    await focused(() => item('a'));
  });
});

describe('the first focus', () => {
  test('the item of a value that the parent gave to the closed select', async () => {
    const root = reactive<Props>({ modelValue: 'apple' });
    await mountSelect({ root });
    await userEvent.click(trigger());
    await focused(() => item('apple'));
    await userEvent.keyboard('{Escape}');
    await closed();
    root.modelValue = 'cherry';
    await nextTick();
    await userEvent.click(trigger());
    await focused(() => item('cherry'));
    expect(item('cherry')).toHaveAttribute('data-highlighted', '');
  });

  test('the item of the value when the open gives each item a new object', async () => {
    const objects = () => ['a', 'b', 'c'].map((id) => ({ value: { id }, text: id }));
    const items = reactive(objects());
    const root = reactive<Props>({
      open: false,
      defaultValue: { id: 'b' },
      isItemEqualToValue: (a: { id: string }, b: { id: string }) => a.id === b.id,
      'onUpdate:open': (open: boolean) => {
        items.splice(0, 3, ...objects());
        root.open = open;
      },
    });
    await mountSelect({ root, items });
    await userEvent.click(trigger());
    await focused(() => popup().querySelectorAll('[role="option"]')[1]!);
    expect(document.activeElement).toHaveAttribute('data-highlighted', '');
  });

  test('the item of the value gets the highlight and the focus', async () => {
    await mountSelect({ root: { defaultValue: 'banana' } });
    await userEvent.click(trigger());
    await focused(() => item('banana'));
    expect(item('banana')).toHaveAttribute('data-highlighted', '');
  });

  test.each([
    { name: 'a listener of openChange', watched: false },
    { name: 'a post watcher of open', watched: true },
  ])('the item of the value that $name sets, and Enter keeps that value', async ({ watched }) => {
    const changes: unknown[] = [];
    const root = reactive<Props>({
      modelValue: 'apple',
      open: false,
      onValueChange: (value: unknown) => changes.push(value),
      onOpenChange: (open: boolean) => {
        if (!watched) setValue(open);
      },
      'onUpdate:open': (open: boolean) => (root.open = open),
    });
    function setValue(open: unknown) {
      if (open) root.modelValue = 'cherry';
    }
    if (watched) onTestFinished(watch(() => root.open, setValue, { flush: 'post' }));
    await mountSelect({ root });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('cherry'));
    expect(item('cherry')).toHaveAttribute('data-highlighted', '');
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(changes).toEqual([]);
    expect(valueText()).toBe('cherry');
  });

  test('the item of the value that a listener of openChange sets at an open during the leave', async () => {
    const option = (value: string) =>
      popup().querySelectorAll<HTMLElement>('[role="option"]')[value === 'a' ? 0 : 1]!;
    const root = reactive<Props>({
      modelValue: 'a',
      onOpenChange: (open: boolean) => {
        if (open) root.modelValue = root.modelValue === 'b' ? 'a' : 'b';
      },
    });
    mount(SelectInTransition, { root, popup: { style: 'transition-duration: 100s' } });
    await nextTick();
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => option('b'));
    await userEvent.keyboard('{Escape}');
    expect(popup()).toHaveClass('pop-leave-active');
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => option('a'));
    expect(option('a')).toHaveAttribute('data-highlighted', '');
    await finishAnimations(popup());
  });

  test('with multiple, the first selected item in the document', async () => {
    await mountSelect({ root: { multiple: true, defaultValue: ['cherry', 'apricot'] } });
    await userEvent.click(trigger());
    await focused(() => item('apricot'));
  });

  test('the item of the value scrolls into the view of the list at the open', async () => {
    await mountSelect({
      root: { defaultValue: 'cherry' },
      popup: { style: 'max-height: 40px; overflow-y: auto; display: block' },
    });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('cherry'));
    const list = popup().getBoundingClientRect();
    const rect = item('cherry').getBoundingClientRect();
    expect(popup().scrollTop).toBeGreaterThan(0);
    expect(rect.bottom).toBeLessThanOrEqual(list.bottom + 1);
  });

  test('after a pointer open with no value, no item, and the list element takes the focus', async () => {
    await mountSelect();
    await userEvent.click(trigger());
    await focused(() => popup());
    expect(popup().querySelector('[data-highlighted]')).toBe(null);
  });

  test('in an aligned popup with no value, the first item', async () => {
    await mountSelect(aligned);
    await userEvent.click(trigger());
    await focused(() => item('apple'));
  });

  test.each([
    { name: 'a press', attrs: {}, target: () => document.body },
    {
      name: 'a press whose `mousedown` a listener prevents',
      attrs: { onMousedown: (event: Event) => event.preventDefault() },
      target: () => document.getElementById('before'),
    },
  ])(
    'after the trigger left the DOM, the close gives the focus to the element that kept it at the open, else to nothing: $name',
    async ({ attrs, target }) => {
      const show = reactive({ trigger: true });
      await mountSelect({ show, trigger: attrs });
      document.getElementById('before')!.focus();
      await userEvent.click(trigger());
      await opened();
      await waitFor(() => expect(popup().contains(document.activeElement)).toBe(true));
      show.trigger = false;
      await nextTick();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(shown(popup())).toBe(false));
      expect(document.activeElement).toBe(target());
    },
  );

  test('finalFocus gets the type of the close', async () => {
    const types: string[] = [];
    await mountSelect({
      popup: {
        finalFocus: (type: string) => {
          types.push(type);
          return true;
        },
      },
    });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(types).toEqual(['keyboard']);
    expect(document.activeElement).toBe(trigger());
  });
});

describe('itemHighlighted', () => {
  /** Props of a root that write each highlight event in `log`, as `value index reason type`. */
  const highlights = (log: string[], props: Props = {}): Props => ({
    ...props,
    onItemHighlighted: (value: unknown, details: SelectRootHighlightEventDetails) =>
      log.push(`${String(value)} ${details.index} ${details.reason} ${details.event?.type}`),
  });

  test('gives the value, the index, the reason and the event of each change, and no value at the close', async () => {
    const log: string[] = [];
    await mountSelect({ root: highlights(log) });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apricot'));
    await userEvent.hover(item('cherry'));
    await waitFor(() => expect(item('cherry')).toHaveAttribute('data-highlighted', ''));
    await userEvent.unhover(item('cherry'));
    await waitFor(() => expect(item('cherry')).not.toHaveAttribute('data-highlighted'));
    await userEvent.keyboard('b');
    await focused(() => item('banana'));
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(log).toEqual([
      'apple 0 none undefined',
      'apricot 1 keyboard keydown',
      'cherry 3 pointer pointermove',
      'undefined -1 pointer pointerleave',
      'banana 2 keyboard keydown',
      'undefined -1 none undefined',
    ]);
  });

  test('gives the same item again at the next open', async () => {
    const log: string[] = [];
    await mountSelect({ root: highlights(log, { defaultValue: 'banana' }) });
    for (let count = 0; count < 2; count += 1) {
      await userEvent.click(trigger());
      await focused(() => item('banana'));
      await userEvent.keyboard('{Escape}');
      await closed();
    }
    const open = ['banana 2 none undefined', 'undefined -1 none undefined'];
    expect(log).toEqual([...open, ...open]);
  });

  test('counts an option that does not show in the index', async () => {
    const log: string[] = [];
    const items = [
      { value: 'apple', text: 'Apple' },
      { value: 'apricot', text: 'Apricot', attrs: { style: 'display: none' } },
      { value: 'banana', text: 'Banana' },
    ];
    await mountSelect({ root: highlights(log), items });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('apple'));
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('banana'));
    expect(log.at(-1)).toBe('banana 2 keyboard keydown');
  });

  test('an ArrowDown over 300 items reads no option after the highlight for its index', async () => {
    const log: string[] = [];
    const items = Array.from({ length: 300 }, (_, index) => ({
      value: `i${index}`,
      text: `Item ${index}`,
    }));
    await mountSelect({ root: highlights(log), items });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('i0'));
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('i1'));
    await nextTick();
    const read = vi.spyOn(Element.prototype, 'matches');
    const walk = vi.spyOn(Element.prototype, 'getElementsByTagName');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await focused(() => item('i2'));
      await nextTick();
      expect(log.at(-1)).toBe('i2 2 keyboard keydown');
      const options = read.mock.contexts.filter(
        (context, call) =>
          read.mock.calls[call]![0] === ':disabled' &&
          (context as Element).getAttribute('role') === 'option',
      );
      expect(new Set(options)).toEqual(new Set([item('i0'), item('i1'), item('i2')]));
      expect(walk).not.toHaveBeenCalled();
    } finally {
      walk.mockRestore();
      read.mockRestore();
    }
  });
});

describe('items that leave', () => {
  test('a value with no item becomes the first value when that has an item, else null', async () => {
    const log: string[] = [];
    const items = reactive([
      { value: 'apple', text: 'Apple' },
      { value: 'banana', text: 'Banana' },
      { value: 'cherry', text: 'Cherry' },
    ]);
    await mountSelect({ root: rootEvents(log, { defaultValue: 'apple' }), items });
    await userEvent.click(trigger());
    await opened();
    await userEvent.click(item('banana'));
    items.splice(1, 1);
    await waitFor(() => expect(valueText()).toBe('apple'));
    items.splice(0, 1);
    await waitFor(() => expect(valueText()).toBe(''));
    expect(log.filter((entry) => entry.startsWith('valueChange'))).toEqual([
      'valueChange "banana" item-press',
      'valueChange "apple" none',
      'valueChange null none',
    ]);
  });

  test('with multiple, each value with no item goes', async () => {
    const items = reactive([
      { value: 'apple', text: 'Apple' },
      { value: 'banana', text: 'Banana' },
    ]);
    await mountSelect({ root: { multiple: true, defaultValue: ['apple', 'banana'] }, items });
    trigger().focus();
    await waitFor(() => expect(item('apple')).not.toBe(null));
    items.shift();
    await waitFor(() => expect(valueText()).toBe('banana'));
  });

  test('an item that leaves the list of a closed select changes the value; an added item keeps it', async () => {
    const items = reactive([{ value: 'cherry', text: 'Cherry' }]);
    await mountSelect({ root: { defaultValue: 'cherry' }, items });
    trigger().focus();
    await waitFor(() => expect(item('cherry')).not.toBe(null));
    items.push({ value: 'date', text: 'Date' });
    await wait(10);
    expect(valueText()).toBe('cherry');
    items.shift();
    await waitFor(() => expect(valueText()).toBe(''));
  });

  test('an item that comes after the mount of an empty list and then leaves changes the value', async () => {
    const items = reactive<{ value: string; text: string }[]>([]);
    await mountSelect({ root: { defaultValue: 'cherry' }, items });
    trigger().focus();
    await wait(10);
    items.push({ value: 'cherry', text: 'Cherry' });
    await waitFor(() => expect(item('cherry')).not.toBe(null));
    await wait(10);
    expect(valueText()).toBe('cherry');
    items.shift();
    await waitFor(() => expect(valueText()).toBe(''));
  });

  test('a list that mounts for the first time changes nothing', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log, { defaultValue: 'kiwi' }) });
    trigger().focus();
    await waitFor(() => expect(item('apple')).not.toBe(null));
    await wait(10);
    expect(log).toEqual([]);
    expect(valueText()).toBe('kiwi');
  });

  test('a new value of the parent stays when its item comes in the same update', async () => {
    const log: string[] = [];
    const items = reactive([{ value: 'apple', text: 'Apple' }]);
    const root = rootEvents(log, { modelValue: 'apple' });
    await mountSelect({ root, items });
    trigger().focus();
    await waitFor(() => expect(item('apple')).not.toBe(null));
    root.modelValue = 'leek';
    items.splice(0, 1, { value: 'leek', text: 'Leek' });
    await wait(10);
    expect(log).toEqual([]);
    expect(item('leek')).toHaveAttribute('aria-selected', 'true');
  });

  const valueKinds = [
    { name: 'a string', toValue: (id: string): unknown => id, props: {} },
    {
      name: 'an object with isItemEqualToValue',
      toValue: (id: string): unknown => ({ id }),
      props: { isItemEqualToValue: (a: { id: string }, b: { id: string }) => a.id === b.id },
    },
  ];

  describe('a refetch that gives each item a new element', () => {
    let fetches = 0;

    /** A select with the value `bob`. Each fetch gives the items other keys. */
    async function mountFetched({
      toValue,
      props,
      multiple,
    }: Pick<(typeof valueKinds)[number], 'toValue' | 'props'> & { multiple: boolean }) {
      const fetchItems = (names: string[]) => {
        fetches += 1;
        return names.map((name) => ({
          value: toValue(name),
          text: name,
          key: `${fetches}-${name}`,
          attrs: { id: name },
        }));
      };
      const log: string[] = [];
      const items = reactive(fetchItems(['alice', 'bob', 'carol']));
      const defaultValue = multiple ? [toValue('bob')] : toValue('bob');
      await mountSelect({ root: rootEvents(log, { ...props, multiple, defaultValue }), items });
      trigger().focus();
      await waitFor(() => expect(option('bob')).not.toBe(null));
      const refetch = async (...names: string[]) => {
        const last = option('alice');
        items.splice(0, items.length, ...fetchItems(names));
        await wait(10);
        expect(option('alice')).not.toBe(last);
      };
      return { log, refetch };
    }
    const option = (name: string) => document.getElementById(name);

    test.each(
      valueKinds.flatMap((kind) => [
        { ...kind, multiple: false, empty: 'null' },
        { ...kind, multiple: true, empty: '[]' },
      ]),
    )(
      'keeps $name that comes again, and empties the value when it does not: multiple $multiple',
      async ({ empty, ...setup }) => {
        const { log, refetch } = await mountFetched(setup);
        await refetch('alice', 'bob', 'carol');
        expect(log).toEqual([]);
        expect(option('bob')).toHaveAttribute('aria-selected', 'true');
        await refetch('alice', 'carol');
        expect(log).toEqual([`valueChange ${empty} none`, `update ${empty}`]);
      },
    );
  });

  describe('in a list with the index as its key', () => {
    async function mountList(root: Props, toValue: (id: string) => unknown) {
      const toItem = (id: string) => ({ value: toValue(id), text: id });
      const items = reactive(['apple', 'banana', 'cherry'].map(toItem));
      mount(SelectInField, { noField: true, root, items });
      await nextTick();
      trigger().focus();
      await waitFor(() => expect(item('1')).not.toBe(null));
      await wait(10);
      return items;
    }

    test.each(valueKinds)(
      '$name whose item leaves becomes the first value, else null',
      async ({ toValue, props }) => {
        const log: string[] = [];
        const root = rootEvents(log, { ...props, defaultValue: toValue('apple') });
        const items = await mountList(root, toValue);
        await userEvent.keyboard('b');
        const [apple, banana] = ['apple', 'banana'].map((id) => JSON.stringify(toValue(id)));
        expect(log).toEqual([`valueChange ${banana} none`, `update ${banana}`]);
        log.length = 0;
        items.splice(1, 1);
        await wait(10);
        expect(log).toEqual([`valueChange ${apple} none`, `update ${apple}`]);
        log.length = 0;
        items.splice(0, 1);
        await wait(10);
        expect(log).toEqual(['valueChange null none', 'update null']);
      },
    );

    test.each(valueKinds)(
      'with multiple, $name whose item leaves goes',
      async ({ toValue, props }) => {
        const log: string[] = [];
        const defaultValue = ['apple', 'banana'].map(toValue);
        const root = rootEvents(log, { ...props, multiple: true, defaultValue });
        const items = await mountList(root, toValue);
        items.splice(1, 1);
        await wait(10);
        const apple = JSON.stringify([toValue('apple')]);
        expect(log).toEqual([`valueChange ${apple} none`, `update ${apple}`]);
        log.length = 0;
        items.splice(0, 1);
        await wait(10);
        expect(log).toEqual(['valueChange [] none', 'update []']);
      },
    );

    test.each([{ multiple: false }, { multiple: true }])(
      'a refetch that gives each item a new object keeps the value: multiple $multiple',
      async ({ multiple }) => {
        const log: string[] = [];
        const root = rootEvents(log, { multiple });
        const items = await mountList(root, (id) => ({ id }));
        // The value is the object that the item has, as after a press.
        root.modelValue = multiple ? [items[1]!.value] : items[1]!.value;
        await nextTick();
        items.splice(
          0,
          3,
          ...items.map(({ value, text }) => ({ value: { ...(value as object) }, text })),
        );
        await wait(10);
        expect(log).toEqual([]);
        expect(trigger()).toHaveTextContent('banana');
      },
    );
  });

  describe('a refetch that gives each item a new object', () => {
    type Person = { name: string };
    const fetchPeople = (names: string[]) =>
      names.map((name) => ({ value: { name }, text: name, attrs: { id: name } }));
    const option = (name: string) => document.getElementById(name);

    /** A select with Bob as its value and its list in the DOM. */
    async function mountPeople(setup: { multiple: boolean; controlled?: boolean; open?: boolean }) {
      const log: string[] = [];
      const items = reactive(fetchPeople(['Alice', 'Bob', 'Carol']));
      const bob = items[1]!.value;
      const root = rootEvents(log, {
        multiple: setup.multiple,
        [setup.controlled ? 'modelValue' : 'defaultValue']: setup.multiple ? [bob] : bob,
        itemToStringLabel: (person: Person) => person.name,
      });
      await mountSelect({ root, items });
      trigger().focus();
      await waitFor(() => expect(option('Bob')).not.toBe(null));
      if (setup.open) {
        await userEvent.keyboard('{ArrowDown}');
        await focused(() => option('Bob'));
      }
      await wait(10);
      log.length = 0;
      const refetch = async (...names: string[]) => {
        items.splice(0, items.length, ...fetchPeople(names));
        await wait(10);
      };
      return { log, root, items, refetch };
    }

    test.each([
      { name: 'an uncontrolled, closed select', multiple: false },
      { name: 'an uncontrolled, open select', multiple: false, open: true },
      { name: 'a controlled, closed select', multiple: false, controlled: true },
      { name: 'a controlled, open select', multiple: false, controlled: true, open: true },
      { name: 'an uncontrolled, closed select with multiple', multiple: true },
      { name: 'an uncontrolled, open select with multiple', multiple: true, open: true },
      { name: 'a controlled, closed select with multiple', multiple: true, controlled: true },
      {
        name: 'a controlled, open select with multiple',
        multiple: true,
        controlled: true,
        open: true,
      },
    ])('keeps the value of $name', async (setup) => {
      const { log, refetch } = await mountPeople(setup);
      await refetch('Alice', 'Bob', 'Carol');
      expect(log).toEqual([]);
      expect(valueText()).toBe('Bob');
    });

    test.each([
      { name: 'a select', multiple: false, empty: 'null' },
      { name: 'a select with multiple', multiple: true, empty: '[]' },
    ])('the value of $name goes when its item leaves later', async ({ multiple, empty }) => {
      const { log, refetch } = await mountPeople({ multiple });
      await refetch('Alice', 'Bob', 'Carol');
      await refetch('Alice', 'Bob', 'Carol');
      expect(log).toEqual([]);
      await refetch('Alice', 'Carol');
      expect(log).toEqual([`valueChange ${empty} none`, `update ${empty}`]);
      expect(valueText()).toBe('');
    });

    test('a value that is the reactive proxy of its item stays, and goes when the item leaves later', async () => {
      const log: string[] = [];
      const items = shallowReactive(fetchPeople(['Alice', 'Bob', 'Carol']));
      const root = rootEvents(log, {
        defaultValue: reactive(items[1]!.value),
        itemToStringLabel: (person: Person) => person.name,
      });
      await mountSelect({ root, items });
      trigger().focus();
      await waitFor(() => expect(option('Bob')).not.toBe(null));
      items.splice(0, 3, ...fetchPeople(['Alice', 'Bob', 'Carol']));
      await wait(10);
      expect(log).toEqual([]);
      expect(valueText()).toBe('Bob');
      items.splice(0, 3, ...fetchPeople(['Alice', 'Carol']));
      await wait(10);
      expect(log).toEqual(['valueChange null none', 'update null']);
    });

    test('a parent that keeps a value whose item left gets one change', async () => {
      const { log, refetch } = await mountPeople({ multiple: false, controlled: true });
      await refetch('Alice', 'Carol');
      await refetch('Alice', 'Carol', 'Dave');
      expect(log).toEqual(['valueChange null none', 'update null']);
      expect(valueText()).toBe('Bob');
    });

    test('keeps the highlight and the focus on an item that a key removes from the value', async () => {
      const objects = () => ['a', 'b', 'c'].map((id) => ({ value: { id }, text: id }));
      const items = reactive(objects());
      const root = reactive<Props>({
        multiple: true,
        modelValue: [{ id: 'b' }, { id: 'c' }],
        isItemEqualToValue: (a: { id: string }, b: { id: string }) => a.id === b.id,
        'onUpdate:modelValue': (value: unknown) => {
          root.modelValue = value;
          items.splice(0, 3, ...objects());
        },
      });
      await mountSelect({ root, items });
      await userEvent.click(trigger());
      const b = () => popup().querySelectorAll('[role="option"]')[1]!;
      await focused(b);
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(b()).toHaveAttribute('aria-selected', 'false'));
      await settle();
      expect(document.activeElement).toBe(b());
      expect(b()).toHaveAttribute('data-highlighted', '');
    });

    test('keeps the highlight of the user when the parent gives the new object as the value', async () => {
      const setup = { multiple: false, controlled: true, open: true };
      const { log, root, items, refetch } = await mountPeople(setup);
      await userEvent.keyboard('{ArrowDown}');
      await focused(() => option('Carol'));
      const refetched = refetch('Alice', 'Bob', 'Carol');
      root.modelValue = items[1]!.value;
      await refetched;
      expect(log).toEqual([]);
      expect(option('Bob')).toHaveAttribute('aria-selected', 'true');
      expect(document.activeElement).toBe(option('Carol'));
      expect(option('Carol')).toHaveAttribute('data-highlighted', '');
    });
  });
});

describe('an item that comes to the value of an open list', () => {
  const itemsOf = (...values: string[]) => values.map((value) => ({ value, text: value }));

  test('gets the highlight when it mounts after its value', async () => {
    const items = reactive(itemsOf('a', 'b'));
    const root = reactive<Props>({ modelValue: 'a' });
    await mountSelect({ root, items });
    await userEvent.click(trigger());
    await focused(() => item('a'));
    root.modelValue = 'c';
    await nextTick();
    expect(item('a')).toHaveAttribute('data-highlighted', '');
    items.push(...itemsOf('c'));
    await focused(() => item('c'));
    expect(item('c')).toHaveAttribute('data-highlighted', '');
  });

  test('gets the highlight when the list was empty at the open', async () => {
    const items = reactive(itemsOf());
    await mountSelect({ root: { defaultValue: 'b' }, items });
    await userEvent.click(trigger());
    await focused(() => popup());
    items.push(...itemsOf('a', 'b', 'c'));
    await focused(() => item('b'));
    expect(item('b')).toHaveAttribute('data-highlighted', '');
  });

  test('gets the highlight when it stays and gets the value', async () => {
    const items = reactive([
      { value: { id: 1 }, text: 'One' },
      { value: { id: 2 }, text: 'Two' },
    ]);
    const root = reactive<Props>({ modelValue: { id: 3 } });
    await mountSelect({ root, items });
    await userEvent.click(trigger());
    await focused(() => popup());
    const two = popup().querySelectorAll('[role="option"]')[1]!;
    items[1]!.value = root.modelValue as { id: number };
    await focused(() => two);
    expect(two).toHaveAttribute('data-highlighted', '');
  });

  test.each([
    { name: 'a select', multiple: false, last: 'd', next: 'b' },
    { name: 'a select with multiple', multiple: true, last: ['d'], next: ['b'] },
  ])('leaves the highlight of the user when it was in the list of $name before', async (setup) => {
    const log: string[] = [];
    const items = reactive(itemsOf('a', 'b', 'c', 'd'));
    const root = rootEvents(log, { modelValue: setup.last, multiple: setup.multiple });
    await mountSelect({ root, items });
    await userEvent.click(trigger());
    await focused(() => item('d'));
    await userEvent.keyboard('{Home}');
    await focused(() => item('a'));
    log.length = 0;
    root.modelValue = setup.next;
    items.splice(2, 2);
    await wait(10);
    expect(log).toEqual([]);
    expect(item('b')).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(item('a'));
    expect(item('a')).toHaveAttribute('data-highlighted', '');
  });

  test('leaves the highlight of the user when the parent gives the value of an item of the list', async () => {
    const root = reactive<Props>({ modelValue: 'z' });
    await mountSelect({ root, items: itemsOf('a', 'b') });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await focused(() => item('a'));
    root.modelValue = 'b';
    await wait(10);
    expect(item('b')).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(item('a'));
  });

  test('leaves the focus on an element outside the popup', async () => {
    const items = reactive(itemsOf('a'));
    await mountSelect({ root: { modelValue: 'b', open: true, modal: false }, items });
    await focused(() => popup());
    const after = document.getElementById('after')!;
    after.focus();
    items.push(...itemsOf('b'));
    await waitFor(() => expect(item('b')).not.toBe(null));
    await wait(10);
    expect(document.activeElement).toBe(after);
  });
});

describe('the layer', () => {
  test('a modal select locks the scroll of the page and blocks the page; modal false does neither', async () => {
    const props = reactive<Props>({});
    await mountSelect({ root: props });
    await userEvent.click(trigger());
    await opened();
    expect(isScrollLocked()).toBe(true);
    expect(document.querySelector('body > div[role="presentation"]:not([data-testid])')).not.toBe(
      null,
    );
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(isScrollLocked()).toBe(false);
    props.modal = false;
    await nextTick();
    await userEvent.click(trigger());
    await opened();
    expect(isScrollLocked()).toBe(false);
  });

  test('an outside press closes the popup at pointerdown', async () => {
    const log: string[] = [];
    await mountSelect({ root: rootEvents(log, { modal: false }) });
    await userEvent.click(trigger());
    await opened();
    await userEvent.pointer({
      coords: centerOf(document.getElementById('outside')!),
      keys: '[MouseLeft>]',
    });
    await closed();
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    expect(log).toContain('openChange false outside-press');
  });

  test('a select in a popover closes alone; a popover in the popup of a select stays inside it', async () => {
    mount(SelectInPopover);
    await nextTick();
    await userEvent.click(byTestId('popover-trigger'));
    await waitFor(() => expect(byTestId('popover-popup')).not.toBe(null));
    await userEvent.click(trigger());
    await opened();
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(byTestId('popover-popup')).not.toBe(null);
    await userEvent.click(trigger());
    await opened();
    await userEvent.click(byTestId('inner-trigger'));
    await waitFor(() => expect(byTestId('inner-popup')).not.toBe(null));
    await userEvent.click(byTestId('inner-button'));
    expect(shown(popup())).toBe(true);
    expect(byTestId('popover-popup')).not.toBe(null);
  });
});

describe('item alignment', () => {
  function expectAligned(edge: 'left' | 'right', selected = 'banana') {
    const value = byTestId('value').getBoundingClientRect();
    const text = item(selected).firstElementChild!.getBoundingClientRect();
    expect(Math.abs(text.top + text.height / 2 - (value.top + value.height / 2))).toBeLessThan(1);
    expect(Math.abs(text[edge] - value[edge])).toBeLessThan(1);
  }

  test('puts the text of the selected item over the text of the value, with the side none', async () => {
    await mountSelect({ ...aligned, root: { defaultValue: 'banana' }, arrow: {} });
    await userEvent.click(trigger());
    await opened();
    expectAligned('left');
    expect(byTestId('positioner')).toHaveAttribute('data-side', 'none');
    expect(byTestId('positioner').style.position).toBe('fixed');
    expect(byTestId('arrow')).toBe(null);
    expect(isScrollLocked()).toBe(true);
  });

  test('locks the scroll of the page also for a select that is not modal', async () => {
    await mountSelect({ ...aligned, root: { defaultValue: 'banana', modal: false } });
    await userEvent.click(trigger());
    await opened();
    expect(isScrollLocked()).toBe(true);
  });

  test('aligns the inline end in a right-to-left popup', async () => {
    await mountSelect({
      ...aligned,
      root: { defaultValue: 'banana', dir: 'rtl' },
      positioner: { dir: 'rtl' },
      trigger: { style: 'margin-top: 200px; width: 160px' },
    });
    await userEvent.click(trigger());
    await opened();
    expectAligned('right');
  });

  test('with no Select.Value, puts the popup at the inline start of the trigger', async () => {
    const show = reactive({ value: true });
    await mountSelect({
      ...aligned,
      show,
      root: { defaultValue: 'banana' },
      trigger: { style: 'margin: 200px 0 0 100px' },
    });
    show.value = false;
    await nextTick();
    await userEvent.click(trigger());
    await opened();
    const left = byTestId('positioner').getBoundingClientRect().left;
    expect(Math.abs(left - trigger().getBoundingClientRect().left)).toBeLessThan(1);
  });

  test('goes to the anchored place for an open whose trigger is near the top of the view', async () => {
    await mountSelect({ root: { defaultValue: 'banana' }, positioner: {} });
    await userEvent.click(trigger());
    await opened();
    expect(byTestId('positioner')).toHaveAttribute('data-side', 'bottom');
  });

  test('grows toward the free edge when the user scrolls the list', async () => {
    const items = Array.from({ length: 40 }, (_, index) => ({
      value: `i${index}`,
      text: `Item ${index}`,
    }));
    await mountSelect({
      ...aligned,
      items,
      root: { defaultValue: 'i1' },
      trigger: { style: 'position: fixed; top: 400px; left: 20px' },
    });
    await userEvent.click(trigger());
    await opened();
    const positioner = byTestId('positioner');
    const before = positioner.getBoundingClientRect().height;
    popup().scrollTop = 40;
    await waitFor(() => expect(positioner.getBoundingClientRect().height).toBeGreaterThan(before));
  });

  const longList = Array.from({ length: 40 }, (_, index) => ({
    value: `i${index}`,
    text: `Item ${index}`,
  }));
  const middleOf = (element: Element) => {
    const { top, height } = element.getBoundingClientRect();
    return top + height / 2;
  };

  test.each([
    { value: 'i2', style: '' },
    { value: 'i20', style: 'margin: 16px' },
  ])(
    'VUE-194: a popup over the trigger grows from the middle of the value, under the text of the item $value (popup style: "$style")',
    async ({ value, style }) => {
      await mountSelect({
        ...aligned,
        items: longList,
        root: { defaultValue: value },
        trigger: { style: 'position: fixed; top: 400px; left: 20px' },
        popup: { style },
      });
      await userEvent.click(trigger());
      await opened();
      await waitFor(() =>
        expect(byTestId('positioner').style.getPropertyValue('--transform-origin')).toMatch(
          /^50% .+%$/,
        ),
      );
      expect(Math.abs(scaleOrigin(popup()).y - middleOf(byTestId('value')))).toBeLessThanOrEqual(
        0.5,
      );
      expect(
        Math.abs(middleOf(item(value).firstElementChild!) - middleOf(byTestId('value'))),
      ).toBeLessThan(1);
    },
  );

  test('VUE-194: a popup over the trigger that grows while the user scrolls the list keeps its transform origin at the value', async () => {
    await mountSelect({
      ...aligned,
      items: longList,
      root: { defaultValue: 'i1' },
      trigger: { style: 'position: fixed; top: 400px; left: 20px' },
    });
    await userEvent.click(trigger());
    await opened();
    const positioner = byTestId('positioner');
    const before = positioner.getBoundingClientRect().height;
    popup().scrollTop = 40;
    await waitFor(() => expect(positioner.getBoundingClientRect().height).toBeGreaterThan(before));
    // The origin follows in the task of the growth.
    await waitSingleFrame();
    expect(Math.abs(scaleOrigin(popup()).y - middleOf(byTestId('value')))).toBeLessThanOrEqual(0.5);
  });

  test.each([
    { name: 'a border at the bottom of the popup', value: 'i20', popup: 'border: 2px solid' },
    {
      name: 'a padding and a border of the positioner',
      value: 'i2',
      positioner: 'padding: 6px; border: 3px solid',
    },
    { name: 'other margins of the positioner', value: 'i20', positioner: 'margin: 30px 0 10px' },
  ])(
    'puts the text of the selected item over the text of the value with $name',
    async ({ value, popup: popupStyle, positioner }) => {
      await mountSelect({
        ...aligned,
        items: longList,
        root: { defaultValue: value },
        trigger: { style: 'position: fixed; top: 400px; left: 20px' },
        positioner: { style: positioner },
        popup: { style: popupStyle },
      });
      await userEvent.click(trigger());
      await opened();
      expect(
        Math.abs(middleOf(item(value).firstElementChild!) - middleOf(byTestId('value'))),
      ).toBeLessThan(1);
    },
  );

  test.each([
    { name: 'a heading before the list', heading: { style: 'height: 40px; margin: 0' } },
    { name: 'a footer after the list', footer: { style: 'height: 30px; margin: 0' } },
  ])(
    'VUE-196: with $name, puts the text of the selected item over the text of the value where the list ends in the view',
    async ({ heading, footer }) => {
      await mountSelect({
        ...aligned,
        items: longList.slice(0, 30),
        list: {},
        heading,
        footer,
        root: { defaultValue: 'i28' },
        trigger: { style: 'position: fixed; top: 300px; left: 20px' },
      });
      await userEvent.click(trigger());
      await opened();
      expect(
        Math.abs(middleOf(item('i28').firstElementChild!) - middleOf(byTestId('value'))),
      ).toBeLessThan(1);
      const end = byTestId(footer ? 'footer' : 'list').getBoundingClientRect().bottom;
      expect(end).toBeLessThanOrEqual(popup().getBoundingClientRect().bottom + 0.5);
    },
  );

  test('a popup over the trigger in the `element` slot, with a `Select.List`, hides when it closes', async () => {
    mount(SelectPopupElement);
    await nextTick();
    await userEvent.click(trigger());
    await opened();
    expect(byTestId('positioner')).toHaveAttribute('data-side', 'none');
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(popup()).toHaveAttribute('hidden');
  });

  describe('with a CSS zoom on <html>', () => {
    function zoomPage(zoom: number) {
      const html = document.documentElement;
      html.style.zoom = String(zoom);
      onTestFinished(() => {
        html.style.removeProperty('zoom');
      });
    }

    const view = () => document.documentElement;

    test.each([0.9, 1.25])(
      'of %s, puts the text of the selected item over the text of the value, with the side none',
      async (zoom) => {
        zoomPage(zoom);
        await mountSelect({
          ...aligned,
          items: longList,
          root: { defaultValue: 'i1' },
          trigger: { style: 'position: fixed; top: 400px; left: 20px' },
        });
        await userEvent.click(trigger());
        await opened();
        expectAligned('left', 'i1');
        expect(byTestId('positioner')).toHaveAttribute('data-side', 'none');
      },
    );

    test.each([0.9, 1.25])(
      'of %s, a popup over the trigger grows by the scroll of its list up to the margin at the top of the view',
      async (zoom) => {
        zoomPage(zoom);
        await mountSelect({
          ...aligned,
          // Taller than the view also at a zoom of 0.9, so the popup can fill the view.
          items: Array.from({ length: 80 }, (_, index) => ({
            value: `i${index}`,
            text: `Item ${index}`,
          })),
          root: { defaultValue: 'i1' },
          trigger: { style: 'position: fixed; top: 400px; left: 20px' },
        });
        await userEvent.click(trigger());
        await opened();
        popup().scrollTop = 2000;
        // The margins of the positioner are 10 px of its own pixels.
        const positioner = byTestId('positioner');
        await waitFor(() =>
          expect(Math.abs(positioner.getBoundingClientRect().top - 10 * zoom)).toBeLessThan(1),
        );
        const bottom = view().clientHeight - 10 * zoom;
        expect(Math.abs(positioner.getBoundingClientRect().bottom - bottom)).toBeLessThan(1);
      },
    );

    test.each([0.9, 1.25])(
      'of %s, a popup over a trigger at the right edge of the view keeps 5 px of its own pixels to that edge',
      async (zoom) => {
        zoomPage(zoom);
        await mountSelect({
          ...aligned,
          root: { defaultValue: 'banana' },
          trigger: { style: 'position: fixed; top: 400px; right: 0' },
          popup: { style: 'width: 200px' },
        });
        await userEvent.click(trigger());
        await opened();
        const right = byTestId('positioner').getBoundingClientRect().right;
        expect(Math.abs(right - (view().clientWidth - 5 * zoom))).toBeLessThan(1);
      },
    );
  });

  test('VUE-195: in a popup with a CSS zoom, puts the text of the selected item over the text of the value', async () => {
    await mountSelect({
      ...aligned,
      items: longList,
      root: { defaultValue: 'i20' },
      trigger: { style: 'position: fixed; top: 400px; left: 20px' },
      popup: { style: 'zoom: 2' },
    });
    await userEvent.click(trigger());
    await opened();
    const text = item('i20').firstElementChild!;
    // As in `expectAligned`, the text can be one pixel of the list off: 2 px at `zoom: 2`.
    await waitFor(() =>
      expect(Math.abs(middleOf(text) - middleOf(byTestId('value')))).toBeLessThan(2),
    );
  });

  test('VUE-195: a popup over the trigger with a CSS zoom grows by the scroll of its list, up to its max-height', async () => {
    await mountSelect({
      ...aligned,
      items: longList,
      root: { defaultValue: 'i1' },
      trigger: { style: `position: fixed; top: ${innerHeight - 300}px; left: 20px` },
      popup: { style: 'zoom: 2; max-height: 200px' },
    });
    await userEvent.click(trigger());
    await opened();
    const positioner = byTestId('positioner');
    const before = positioner.getBoundingClientRect().height;
    expect(before).toBeLessThan(2 * 200 - 20);
    popup().scrollTop = 10;
    await waitFor(() =>
      expect(Math.abs(positioner.getBoundingClientRect().height - (before + 2 * 10))).toBeLessThan(
        1,
      ),
    );
    popup().scrollTop = 100;
    await waitFor(() =>
      expect(Math.abs(positioner.getBoundingClientRect().height - 2 * 200)).toBeLessThan(1),
    );
  });

  test('VUE-195: a popup over the trigger with a CSS zoom, pinned to the top of the view, grows by the scroll of its list', async () => {
    await mountSelect({
      ...aligned,
      items: longList,
      root: { defaultValue: 'i38' },
      trigger: { style: 'position: fixed; top: 400px; left: 20px' },
      popup: { style: 'zoom: 2' },
    });
    await userEvent.click(trigger());
    await opened();
    const positioner = byTestId('positioner');
    expect(Math.abs(positioner.getBoundingClientRect().top - 10)).toBeLessThan(1);
    const before = positioner.getBoundingClientRect().height;
    popup().scrollTop -= 10;
    // One pixel of the list at `zoom: 2` spans two pixels of the view.
    await waitFor(() =>
      expect(Math.abs(positioner.getBoundingClientRect().height - (before + 2 * 10))).toBeLessThan(
        2,
      ),
    );
  });

  test('VUE-195: a popup with a CSS zoom goes to the anchored place when the room below the trigger is less than its content', async () => {
    await mountSelect({
      ...aligned,
      root: { defaultValue: 'apple' },
      trigger: { style: `position: fixed; top: ${innerHeight - 95}px; left: 20px` },
      popup: { style: 'zoom: 2; max-height: 60px; line-height: 20px' },
    });
    await userEvent.click(trigger());
    await opened();
    expect(byTestId('positioner')).toHaveAttribute('data-side', 'top');
  });

  test('a resize of the window closes the popup', async () => {
    const log: string[] = [];
    await mountSelect({ ...aligned, root: rootEvents(log, { defaultValue: 'banana' }) });
    await userEvent.click(trigger());
    await opened();
    window.dispatchEvent(new UIEvent('resize'));
    await closed();
    expect(log).toContain('openChange false window-resize');
  });

  test('a reopen puts the text over the value again', async () => {
    await mountSelect({ ...aligned, root: { defaultValue: 'banana' } });
    await userEvent.click(trigger());
    await opened();
    await userEvent.keyboard('{Escape}');
    await closed();
    trigger().style.marginTop = '260px';
    await userEvent.click(trigger());
    await opened();
    expectAligned('left');
  });
});

describe('scroll arrows', () => {
  test('show while the list can scroll in their direction; a pointer move on one scrolls the list', async () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      value: `i${index}`,
      text: `Item ${index}`,
    }));
    await mountSelect({
      items,
      popup: { style: 'max-height: 120px; overflow-y: auto' },
      arrows: {},
    });
    await userEvent.click(trigger());
    await opened();
    expect(byTestId('up')).toBe(null);
    await waitFor(() => expect(byTestId('down')).not.toBe(null));
    expect(byTestId('down')).toHaveAttribute('aria-hidden', 'true');
    expect(popup()).toHaveClass('vase-ui-disable-scrollbar');
    const down = centerOf(byTestId('down'));
    await userEvent.pointer({ coords: { x: down.x, y: down.y - 1 } });
    await userEvent.pointer({ coords: down });
    await waitFor(() => expect(popup().scrollTop).toBeGreaterThan(0));
    await waitFor(() => expect(byTestId('up')).not.toBe(null));
  });

  test('the scroll arrow enters again when the list scrolls back during its leave', async () => {
    mount(SelectArrowsInTransition);
    const arrows = () => [...document.querySelectorAll('.down')];
    await waitFor(() => expect(arrows()).toHaveLength(1));
    await settle();
    const [old] = arrows();
    const down = nextEvent(popup(), 'scroll');
    popup().scrollTop = popup().scrollHeight;
    await down;
    await nextTick();
    expect(old).toHaveClass('v-leave-active');
    const up = nextEvent(popup(), 'scroll');
    popup().scrollTop = 0;
    await up;
    await nextTick();
    expect(arrows().find((arrow) => arrow !== old)).toHaveClass('v-enter-active');
    await waitFor(() => expect(arrows().map((arrow) => arrow.className)).toEqual(['down']));
  });

  test('a kept arrow stays with hidden while the list cannot scroll', async () => {
    await mountSelect({ arrows: { keepMounted: true } });
    await userEvent.click(trigger());
    await opened();
    expect(byTestId('up')).toHaveAttribute('hidden');
  });
});
