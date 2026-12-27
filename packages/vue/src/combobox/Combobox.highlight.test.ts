import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive, shallowReactive, watch } from 'vue';
import type { ComboboxRootHighlightEventDetails } from '@vase-ui/vue/combobox';
import ComboboxChipScene from '../../test/fixtures/ComboboxChipScene.vue';
import ComboboxInlineScene from '../../test/fixtures/ComboboxInlineScene.vue';
import ComboboxParts from '../../test/fixtures/ComboboxParts.vue';
import ComboboxPieces from '../../test/fixtures/ComboboxPieces.vue';
import ComboboxStatic from '../../test/fixtures/ComboboxStatic.vue';
import ComboboxTeleport from '../../test/fixtures/ComboboxTeleport.vue';
import { fireEvent } from '../../test/fireEvent';
import { mount, settle } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { byTestId, opened, closed } from '../../test/page';

type Props = Record<string, unknown>;

const input = () => byTestId('input') as HTMLInputElement;
const trigger = () => byTestId('trigger')!;
const popup = () => byTestId('popup');
const item = (name: string) => byTestId(`item-${name}`)!;
const highlighted = () => document.querySelector('[data-highlighted]')?.textContent?.trim() ?? null;

/** Checks that `name` has the highlight, and that the input names it. */
async function expectHighlight(name: string | null) {
  await waitFor(() => expect(highlighted()).toBe(name));
  if (name === null) expect(input()).not.toHaveAttribute('aria-activedescendant');
  else expect(input()).toHaveAttribute('aria-activedescendant', item(name).id);
}

/** Root props that write each highlight event in `log`, as `value index reason`. */
function logHighlights(log: string[], props: Props = {}): Props {
  return {
    ...props,
    onItemHighlighted: (value: unknown, details: ComboboxRootHighlightEventDetails) =>
      log.push(`${String(value)} ${details.index} ${details.reason}`),
  };
}

/** Records the elements that `scrollIntoView` scrolls to in this case. */
function spyScroll() {
  const spy = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
  onTestFinished(() => spy.mockRestore());
  return spy;
}

test('a pointer that moves from an item to an element in the next item gives no event of no item', async () => {
  const log: string[] = [];
  mount(ComboboxParts, {
    items: ['apple', 'banana'],
    root: logHighlights(log, { defaultOpen: true }),
  });
  await opened(popup);
  const icon = item('banana').appendChild(document.createElement('span'));
  icon.textContent = '✓';
  await userEvent.hover(item('apple'));
  await expectHighlight('apple');
  await userEvent.hover(icon);
  await waitFor(() => expect(item('banana')).toHaveAttribute('data-highlighted'));
  expect(log).toEqual(['apple 0 pointer', 'banana 1 pointer']);
});

describe('an inline list with a value', () => {
  test('the selected item has the highlight at the mount, and the list scrolls to it', async () => {
    const scroll = spyScroll();
    mount(ComboboxInlineScene, { root: { defaultValue: 'banana' } });
    await expectHighlight('banana');
    expect(scroll.mock.contexts).toContain(item('banana'));
  });

  test('a new value after the focus left the input gets no highlight', async () => {
    const root = reactive<Props>({ modelValue: 'banana' });
    mount(ComboboxInlineScene, { root });
    await expectHighlight('banana');
    await userEvent.click(input());
    await userEvent.click(byTestId('after')!);
    root.modelValue = 'cherry';
    await settle();
    await expectHighlight(null);
  });

  test('a value that comes after the focus left the input gets no highlight and no scroll', async () => {
    const root = reactive<Props>({ modelValue: null });
    mount(ComboboxInlineScene, { root });
    await userEvent.click(input());
    await userEvent.click(byTestId('after')!);
    const scroll = spyScroll();
    root.modelValue = 'banana';
    await settle();
    await expectHighlight(null);
    expect(scroll).not.toHaveBeenCalled();
  });

  test('typed text removes the highlight and moves it to no other item', async () => {
    mount(ComboboxInlineScene, {
      items: ['apple', 'banana', 'blueberry', 'cherry'],
      root: { defaultValue: 'banana' },
    });
    await expectHighlight('banana');
    await userEvent.click(input());
    await userEvent.keyboard('{End}{Backspace>6/}b');
    await waitFor(() => expect(byTestId('item-cherry')).toBe(null));
    await expectHighlight(null);
  });

  test('with no value, an emptied text gives the highlight to no item', async () => {
    mount(ComboboxInlineScene, { items: ['apple', 'banana', 'blueberry', 'cherry'] });
    await userEvent.click(input());
    await userEvent.keyboard('b{ArrowDown}{ArrowDown}');
    await expectHighlight('blueberry');
    await userEvent.clear(input());
    await expectHighlight(null);
  });

  test('a multiple list highlights the first selected item at the mount; a deselect of another item keeps no highlight on it', async () => {
    mount(ComboboxInlineScene, {
      items: ['apple', 'banana', 'cherry', 'date', 'elderberry'],
      root: { multiple: true, defaultValue: ['apple', 'date'] },
    });
    await expectHighlight('apple');
    await userEvent.click(item('date'));
    await waitFor(() => expect(item('date')).toHaveAttribute('aria-selected', 'false'));
    expect(item('apple')).not.toHaveAttribute('data-highlighted');
  });

  test('a first text that filters out the selected item highlights no other item', async () => {
    mount(ComboboxInlineScene, {
      items: ['b0', 'sel', 'b1', 'b2', 'b3'],
      root: { defaultValue: 'sel', defaultInputValue: 'b' },
    });
    await waitFor(() => expect(byTestId('item-sel')).toBe(null));
    await settle();
    await expectHighlight(null);
  });

  test('an emptied text before the selected item arrives keeps the highlight off the item', async () => {
    const items = reactive(['apple', 'cherry']);
    mount(ComboboxInlineScene, { items, root: { defaultValue: 'banana' } });
    input().focus();
    await userEvent.keyboard('{End}{Backspace>6/}');
    expect(input().value).toBe('');
    await expectHighlight(null);
    items.splice(1, 0, 'banana');
    await waitFor(() => expect(byTestId('item-banana')).not.toBe(null));
    await settle();
    await expectHighlight(null);
  });

  test('a hover highlight stays when the selected item arrives later; after a leave, the item gets no highlight', async () => {
    const items = reactive(['apple', 'cherry']);
    const first = mount(ComboboxInlineScene, { items, root: { defaultValue: 'banana' } });
    await userEvent.hover(item('apple'));
    await expectHighlight('apple');
    const scroll = spyScroll();
    items.splice(1, 0, 'banana');
    await settle();
    await expectHighlight('apple');
    expect(scroll).not.toHaveBeenCalled();
    first.unmount();
    const others = reactive(['apple', 'cherry']);
    mount(ComboboxInlineScene, { items: others, root: { defaultValue: 'banana' } });
    await userEvent.hover(item('apple'));
    await expectHighlight('apple');
    await userEvent.unhover(item('apple'));
    await expectHighlight(null);
    others.splice(1, 0, 'banana');
    await settle();
    await expectHighlight(null);
  });

  test('a virtualized list emits the index of the selected item at the mount', async () => {
    const log: string[] = [];
    const items = Array.from({ length: 50 }, (_, index) => `item-${index}`);
    mount(ComboboxInlineScene, {
      items,
      indexes: true,
      root: logHighlights(log, { virtualized: true, defaultValue: 'item-30' }),
    });
    await waitFor(() => expect(log).toContain('item-30 30 none'));
  });
});

describe('the highlight of a single combobox', () => {
  test('a kept list of a root that the parent holds closed takes no highlight from typed text', async () => {
    mount(ComboboxParts, {
      root: { open: false, autoHighlight: true },
      portal: { keepMounted: true },
    });
    await userEvent.type(input(), 'banana');
    await settle();
    expect(input()).not.toHaveAttribute('aria-activedescendant');
    expect(highlighted()).toBe(null);
  });

  test('an emptied text gives the highlight to the selected item with the reason `none`, and scrolls to it', async () => {
    const log: string[] = [];
    const items = Array.from(
      { length: 200 },
      (_, index) => `item-${String(index).padStart(3, '0')}`,
    );
    mount(ComboboxParts, {
      items,
      inputInPopup: true,
      list: { style: 'max-height: 100px; overflow: auto' },
      root: logHighlights(log, { defaultValue: 'item-180', autoHighlight: true }),
    });
    await nextTick();
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    const list = byTestId('list')!;
    await userEvent.type(input(), '9');
    await expectHighlight('item-009');
    await waitFor(() => expect(list.scrollTop).toBe(0));
    log.length = 0;
    await userEvent.clear(input());
    await expectHighlight('item-180');
    expect(log).toContain('item-180 180 none');
    await waitFor(() => {
      const box = list.getBoundingClientRect();
      const rect = item('item-180').getBoundingClientRect();
      expect(rect.top >= box.top && rect.bottom <= box.bottom).toBe(true);
    });
  });

  test('an emptied text with the selected item out of the list gives the highlight to no item', async () => {
    const log: string[] = [];
    const items = reactive(['apple', 'banana', 'cherry']);
    mount(ComboboxStatic, {
      items,
      root: logHighlights(log, { defaultValue: 'banana', defaultOpen: true, autoHighlight: true }),
    });
    await opened(popup);
    await userEvent.type(input(), 'a');
    await waitFor(() => expect(highlighted()).not.toBe(null));
    items.splice(1, 1);
    await nextTick();
    log.length = 0;
    await userEvent.clear(input());
    await settle();
    await expectHighlight(null);
    expect(log.some((entry) => entry.startsWith('banana'))).toBe(false);
  });

  test.each([false, true])(
    'an emptied text that a controlled parent refuses gives the selected item no highlight (input in the popup: %s)',
    async (inputInPopup) => {
      mount(ComboboxParts, {
        items: ['apple', 'banana', 'blueberry', 'cherry'],
        inputInPopup,
        root: { defaultValue: 'banana', inputValue: 'b', defaultOpen: true },
      });
      await opened(popup);
      await userEvent.hover(item('blueberry'));
      await userEvent.unhover(item('blueberry'));
      await expectHighlight(null);
      input().focus();
      await userEvent.keyboard('{Backspace}');
      await settle();
      expect(input().value).toBe('b');
      await expectHighlight(null);
    },
  );

  test('with no `items`, a value that the parent clears or sets to an unknown value while closed gives no highlight at the next open', async () => {
    for (const next of [null, 'dragonfruit']) {
      const root = reactive<Props>({ modelValue: 'banana' });
      root['onUpdate:modelValue'] = (value: unknown) => (root.modelValue = value);
      const { unmount } = mount(ComboboxStatic, { root });
      await userEvent.click(input());
      await opened(popup);
      await expectHighlight('banana');
      await userEvent.keyboard('{Escape}');
      await closed(popup);
      root.modelValue = next;
      await nextTick();
      await userEvent.click(input());
      await opened(popup);
      await settle();
      await expectHighlight(null);
      unmount();
    }
  });

  test('with no `items` and a kept popup, the selected item is known before the first open', async () => {
    const log: string[] = [];
    mount(ComboboxStatic, {
      portal: { keepMounted: true },
      root: logHighlights(log, { defaultValue: 'banana' }),
    });
    await waitFor(() => expect(item('banana')).toHaveAttribute('aria-selected', 'true'));
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('banana');
  });

  test('with no `items`, a value that changes while open gets the highlight at the next open, and the old item none', async () => {
    const log: string[] = [];
    const root = reactive<Props>(logHighlights(log, { modelValue: 'banana' }));
    mount(ComboboxStatic, { root });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('banana');
    root.modelValue = 'cherry';
    await nextTick();
    expect(popup()).not.toBe(null);
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    log.length = 0;
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('cherry');
    expect(log.some((entry) => entry.startsWith('banana'))).toBe(false);
  });

  test('a value object that the parent makes again with the same contents gets the highlight at the next open', async () => {
    const apple = { id: 1, label: 'apple' };
    const banana = { id: 2, label: 'banana' };
    const cherry = { id: 3, label: 'cherry' };
    const root = reactive<Props>({
      modelValue: { id: 2, label: 'banana' },
      isItemEqualToValue: (a: { id: number }, b: { id: number }) => a.id === b.id,
      itemToStringLabel: (value: { label: string }) => value.label,
    });
    mount(ComboboxStatic, { items: [apple, banana, cherry], root });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('banana');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    root.modelValue = { id: 2, label: 'banana' };
    await nextTick();
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('banana');
  });

  test.each([
    { name: 'an inline list', scene: ComboboxInlineScene },
    { name: 'a list with no `items`', scene: ComboboxStatic },
  ])(
    'in $name, a value of the parent whose item mounts later takes the highlight from another item',
    async ({ scene }) => {
      const items = reactive(['apple', 'banana']);
      const root = reactive<Props>({ modelValue: 'apple', inputValue: '' });
      mount(scene, { items, root });
      await userEvent.click(input());
      await expectHighlight('apple');
      await userEvent.keyboard('{ArrowDown}');
      await expectHighlight('banana');
      root.modelValue = 'cherry';
      await settle();
      await expectHighlight('banana');
      items.push('cherry');
      await expectHighlight('cherry');
    },
  );

  test('a value of the parent whose item is in the list leaves the highlight of the user', async () => {
    const root = reactive<Props>({ modelValue: 'Apple' });
    mount(ComboboxParts, { root });
    await userEvent.click(input());
    await expectHighlight('Apple');
    await userEvent.keyboard('{ArrowDown}');
    await expectHighlight('Apricot');
    root.modelValue = 'Banana';
    await waitFor(() => expect(item('Banana')).toHaveAttribute('aria-selected', 'true'));
    await settle();
    await expectHighlight('Apricot');
  });

  test('new objects that `isItemEqualToValue` finds equal keep the highlight on the value, and Enter picks the new object', async () => {
    const fruit = (label: string, rank: number) => ({ label, rank });
    type Fruit = ReturnType<typeof fruit>;
    const picks: Fruit[] = [];
    const root = shallowReactive<Props>({
      items: ['Pear', 'Plum', 'Lime'].map(fruit),
      isItemEqualToValue: (a: Fruit, b: Fruit) => a.rank === b.rank,
      onValueChange: (value: Fruit) => picks.push(value),
    });
    mount(ComboboxParts, { labels: true, root });
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expectHighlight('Lime');
    // The ranks of the new objects belong to other fruits.
    const items = ['Lime', 'Pear', 'Plum'].map(fruit);
    root.items = items;
    root.isItemEqualToValue = (a: Fruit, b: Fruit) => a.label === b.label;
    await waitFor(() => expect(item('Lime').nextElementSibling).toBe(item('Pear')));
    await expectHighlight('Lime');
    await userEvent.keyboard('{Enter}');
    expect(picks).toEqual([items[0]]);
  });

  test('a new object for the same value and a new order of the items leave the highlight of the user', async () => {
    const objects = ['A', 'B', 'C'].map((label) => ({ label }));
    const log: string[] = [];
    const root = shallowReactive<Props>({
      modelValue: { label: 'A' },
      items: objects,
      isItemEqualToValue: (a: { label: string }, b: { label: string }) => a.label === b.label,
      onItemHighlighted: (value: { label: string }, details: ComboboxRootHighlightEventDetails) =>
        log.push(`${value.label} ${details.index}`),
    });
    mount(ComboboxParts, { labels: true, root });
    await userEvent.click(input());
    await expectHighlight('A');
    await userEvent.keyboard('{ArrowDown}');
    await expectHighlight('B');
    log.length = 0;
    root.modelValue = { label: 'A' };
    root.items = [objects[1], objects[2], objects[0]];
    await waitFor(() => expect(log).toEqual(['B 0']));
    root.modelValue = { label: 'A' };
    root.items = [objects[2], objects[1], objects[0]];
    await waitFor(() => expect(log).toEqual(['B 0', 'B 1']));
    await expectHighlight('B');
  });

  test('BUG-6367: the highlight of a key stays on its item when the parent changes the text and the items in one update', async () => {
    const root = shallowReactive<Props>({
      items: ['Apple', 'Apricot', 'Avocado'],
      modelValue: 'Apple',
      inputValue: 'Apple',
      filter: null,
    });
    mount(ComboboxParts, { root });
    await userEvent.click(input());
    await expectHighlight('Apple');
    await userEvent.keyboard('{ArrowDown}');
    await expectHighlight('Apricot');
    root.inputValue = '';
    root.items = ['Apricot', 'Avocado', 'Apple'];
    await waitFor(() => expect(item('Apricot').nextElementSibling).toBe(item('Avocado')));
    await settle();
    await expectHighlight('Apricot');
  });

  test('Enter picks the item of the pointer after a status text above it moves it away from a pointer that rests', async () => {
    const text = reactive({ status: '' });
    mount(ComboboxPieces, { scene: 'Status', text });
    await waitFor(() => expect(document.querySelector('[role="option"]')).not.toBe(null));
    const control = document.querySelector('input')!;
    const option = document.querySelector<HTMLElement>('[role="option"]')!;
    control.focus();
    await userEvent.hover(option);
    await waitFor(() => expect(highlighted()).toBe('a'));
    text.status = 'One letter.';
    await waitFor(() => expect(byTestId('status')!.matches(':hover')).toBe(true));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(control.value).toBe('a'));
  });
});

describe('the highlight of a multiple combobox', () => {
  test('the popup with the input opens with no text, and the first selected item in the order of the list has the highlight', async () => {
    const log: string[] = [];
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: logHighlights(log, { multiple: true, defaultValue: ['banana', 'apple'] }),
    });
    await userEvent.click(trigger());
    await opened(popup);
    expect(input().value).toBe('');
    expect(item('apple')).toHaveAttribute('aria-selected', 'true');
    expect(item('banana')).toHaveAttribute('aria-selected', 'true');
    await expectHighlight('apple');
    expect(log).toContain('apple 0 none');
  });

  test('with items that render one by one, and in groups, the first selected item in the order of the list has the highlight', async () => {
    const first = mount(ComboboxStatic, {
      root: { multiple: true, defaultValue: ['banana', 'apple', 'cherry'] },
    });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('apple');
    first.unmount();
    mount(ComboboxParts, {
      grouped: true,
      items: [
        { name: 'Vegetables', items: ['spinach'] },
        { name: 'Fruits', items: ['plum'] },
      ],
      root: { multiple: true, defaultValue: ['plum', 'spinach'] },
    });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('spinach');
  });

  test('ArrowDown on the trigger opens at the first selected item, and the arrow keys go on from it', async () => {
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['banana'] },
    });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await opened(popup);
    await expectHighlight('banana');
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.keyboard('{ArrowDown}');
    await expectHighlight('cherry');
    await userEvent.keyboard('{ArrowUp}');
    await expectHighlight('banana');
  });

  test('a pick that a controlled parent refuses keeps the highlight on the item', async () => {
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, modelValue: ['apple'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'banana');
    await waitFor(() => expect(byTestId('item-apple')).toBe(null));
    await userEvent.click(item('banana'));
    await waitFor(() => expect(input().value).toBe(''));
    await expectHighlight('banana');
    expect(item('banana')).toHaveAttribute('aria-selected', 'false');
  });

  test('a pick with the keys after a filter keeps the highlight on the picked item; a deselect with the pointer keeps it too', async () => {
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['apple', 'banana'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'cherry');
    await waitFor(() => expect(byTestId('item-apple')).toBe(null));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(input().value).toBe(''));
    await expectHighlight('cherry');
    await userEvent.click(item('banana'));
    await waitFor(() => expect(item('banana')).toHaveAttribute('aria-selected', 'false'));
    expect(popup()).not.toBe(null);
    expect(item('apple')).not.toHaveAttribute('data-highlighted');
    await expectHighlight('banana');
  });

  test('a pick after a filter keeps the popup open and highlights the picked item', async () => {
    const log: string[] = [];
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: logHighlights(log, { multiple: true, defaultValue: ['apple'] }),
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'cherry');
    await userEvent.click(item('cherry'));
    await waitFor(() => expect(input().value).toBe(''));
    expect(popup()).not.toBe(null);
    expect(item('cherry')).toHaveAttribute('aria-selected', 'true');
    await expectHighlight('cherry');
    expect(log.at(-1)).toMatch(/^cherry 2 /);
  });

  test('a deselect after a filter gives the highlight back to the first selected item; with no other value, to no item', async () => {
    const first = mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['apple', 'banana'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'banana');
    await userEvent.click(item('banana'));
    await waitFor(() => expect(input().value).toBe(''));
    await expectHighlight('apple');
    first.unmount();
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['banana'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'banana');
    await userEvent.click(item('banana'));
    await waitFor(() => expect(input().value).toBe(''));
    expect(item('banana')).toHaveAttribute('aria-selected', 'false');
    await expectHighlight(null);
  });

  test('an emptied text gives the highlight to the first selected item once, with the input in the popup and outside', async () => {
    const log: string[] = [];
    const first = mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: logHighlights(log, { multiple: true, defaultValue: ['apple', 'banana'] }),
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'banana');
    await waitFor(() => expect(byTestId('item-apple')).toBe(null));
    log.length = 0;
    await userEvent.clear(input());
    await expectHighlight('apple');
    expect(log).toEqual(['apple 0 none']);
    first.unmount();
    mount(ComboboxParts, {
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['apple', 'banana'] },
    });
    await userEvent.click(input());
    await userEvent.type(input(), 'banana');
    await waitFor(() => expect(byTestId('item-apple')).toBe(null));
    await userEvent.clear(input());
    await expectHighlight('apple');
  });

  test('a text typed before Escape is gone at the next open, and the first selected item has the highlight', async () => {
    mount(ComboboxParts, {
      inputInPopup: true,
      items: ['apple', 'banana', 'cherry'],
      root: { multiple: true, defaultValue: ['apple', 'banana'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'cherry');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    await userEvent.click(trigger());
    await opened(popup);
    expect(input().value).toBe('');
    await expectHighlight('apple');
  });

  test('an emptied text scrolls the first selected item into view', async () => {
    const items = Array.from({ length: 100 }, (_, index) => `item ${index}`);
    mount(ComboboxParts, {
      inputInPopup: true,
      items,
      list: { style: 'max-height: 100px; overflow: auto' },
      root: { multiple: true, defaultValue: ['item 80'] },
    });
    await userEvent.click(trigger());
    await opened(popup);
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await userEvent.type(input(), 'item 0');
    await waitFor(() => expect(byTestId('item-item 80')).toBe(null));
    const scroll = spyScroll();
    await userEvent.clear(input());
    await expectHighlight('item 80');
    expect(scroll.mock.contexts).toContain(item('item 80'));
  });

  test('a value that the parent changes or empties gets the highlight at the next open', async () => {
    const root = reactive<Props>({ multiple: true, modelValue: ['apple', 'banana'] });
    mount(ComboboxStatic, { root });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('apple');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    root.modelValue = ['cherry'];
    await nextTick();
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('cherry');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    root.modelValue = [];
    await nextTick();
    await userEvent.click(input());
    await opened(popup);
    await settle();
    await expectHighlight(null);
  });

  test('the first selected item follows a new value of its item and an item that leaves', async () => {
    const items = reactive(['apple', 'banana', 'cherry']);
    mount(ComboboxStatic, {
      items,
      root: { multiple: true, defaultValue: ['apple', 'cherry'] },
    });
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('apple');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    items.splice(0, 1);
    await nextTick();
    await userEvent.click(input());
    await opened(popup);
    await expectHighlight('cherry');
  });
});

describe('the index of a highlight', () => {
  test('a virtual item that mounts for the highlight needs no full walk of the list', async () => {
    const items = reactive(['a', 'b']);
    mount(ComboboxStatic, { items, root: { virtualized: true, items: ['a', 'b', 'c', 'd'] } });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expectHighlight(null);
    const walk = vi.spyOn(byTestId('list')!, 'getElementsByTagName');
    onTestFinished(() => walk.mockRestore());
    items.push('c', 'd');
    await expectHighlight('c');
    expect(walk).not.toHaveBeenCalled();
  });

  for (const field of ['nodeType', 'getElementsByTagName']) {
    test.each(['after', 'before'])(
      `counts an item that Teleport moves before the list in a form with a ${field} field (%s observer delivery)`,
      async (when) => {
        const log: string[] = [];
        const { exposed } = mount(ComboboxTeleport, { root: logHighlights(log), field });
        await nextTick();
        input().focus();
        await userEvent.keyboard('{ArrowDown}');
        await expectHighlight('a');
        expect(log.at(-1)).toBe('a 0 keyboard');

        const x = item('x');
        if (when === 'before') {
          watch(
            () => exposed.outside,
            () => fireEvent.keyDown(input(), { key: 'ArrowDown' }),
            { flush: 'post', once: true },
          );
        }
        exposed.outside = true;
        await nextTick();
        expect(document.querySelector('#before-list form [role="option"]')).toBe(x);
        if (when === 'after') await userEvent.keyboard('{ArrowDown}');
        await expectHighlight('b');
        expect(log.at(-1)).toBe('b 2 keyboard');
      },
    );
  }

  test('counts the items of the groups before the item', async () => {
    const log: string[] = [];
    mount(ComboboxParts, {
      grouped: true,
      items: [
        { name: 'Fruits', items: ['apple', 'banana'] },
        { name: 'Vegetables', items: ['carrot', 'leek'] },
      ],
      root: logHighlights(log),
    });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expectHighlight('carrot');
    expect(log.at(-1)).toBe('carrot 2 keyboard');
  });

  test('counts only the items that a filter keeps', async () => {
    const log: string[] = [];
    mount(ComboboxParts, { root: logHighlights(log) });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.keyboard('an');
    await waitFor(() => expect(byTestId('item-Apple')).toBe(null));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expectHighlight('Mango');
    expect(log.at(-1)).toBe('Mango 1 keyboard');
  });

  test('follows a keyed reorder, which moves the elements of the items', async () => {
    const log: string[] = [];
    const items = reactive(['apple', 'banana', 'cherry', 'date']);
    mount(ComboboxParts, { items, root: logHighlights(log) });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expectHighlight('banana');
    const apple = item('apple');
    items.reverse();
    await waitFor(() =>
      expect([...popup()!.querySelectorAll('[role="option"]')].at(-1)).toBe(apple),
    );
    await userEvent.keyboard('{ArrowDown}');
    await expectHighlight('apple');
    expect(log.at(-1)).toBe('apple 3 keyboard');
  });

  test('changes when an item before the item leaves, with the reason `none`', async () => {
    const log: string[] = [];
    const items = reactive(['apple', 'banana', 'cherry']);
    mount(ComboboxParts, { items, root: logHighlights(log) });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expectHighlight('cherry');
    items.splice(0, 1);
    await waitFor(() => expect(log.at(-1)).toBe('cherry 1 none'));
  });
});

describe('the chips of a multiple combobox', () => {
  test.each([{ disabled: true }, { readonly: true }])(
    'with $0, a press on a remove button removes nothing',
    async (lock) => {
      mount(ComboboxChipScene, {
        remove: {},
        root: { ...lock, defaultValue: ['apple', 'banana'] },
      });
      await nextTick();
      if (lock.disabled) expect(byTestId('chip-apple')).toHaveAttribute('data-disabled', '');
      else expect(byTestId('chip-apple')).toHaveAttribute('data-readonly', '');
      await fireEvent.click(byTestId('remove-apple')!);
      await settle();
      expect(byTestId('chip-apple')).not.toBe(null);
    },
  );
});
