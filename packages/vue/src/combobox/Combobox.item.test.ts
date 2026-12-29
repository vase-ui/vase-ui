import { describe, expect, test } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { ComboboxRootHighlightEventDetails } from '@vase-ui/vue/combobox';
import ComboboxStatic from '../../test/fixtures/ComboboxStatic.vue';
import ComboboxVirtualized from '../../test/fixtures/ComboboxVirtualized.vue';
import { clientCenter, touchDrag } from '../../test/pointer';
import { mount, settle } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { byTestId, opened, closed } from '../../test/page';

type Props = Record<string, unknown>;

const input = () => byTestId('input') as HTMLInputElement;
const popup = () => byTestId('popup');
const item = (name: string) => byTestId(`item-${name}`)!;

async function mountStatic(props: Props = {}) {
  const result = mount(ComboboxStatic, props);
  await nextTick();
  return result;
}

/** Item props that count the `click` events of a developer listener on each item. */
function countedClicks(clicks: Record<string, number>, names: string[]) {
  return Object.fromEntries(
    names.map((name) => {
      clicks[name] = 0;
      return [name, { onClick: () => (clicks[name]! += 1) }];
    }),
  );
}

describe('the click listener of an item', () => {
  test('runs once for a press, and once for Enter on the highlighted item', async () => {
    const clicks: Record<string, number> = {};
    await mountStatic({ itemProps: countedClicks(clicks, ['apple', 'banana', 'cherry']) });
    await userEvent.click(input());
    await opened(popup);
    await userEvent.click(item('banana'));
    expect(clicks.banana).toBe(1);
    await closed(popup);
    await userEvent.click(input());
    await opened(popup);
    // The selected item has the highlight at the open, so ArrowDown goes to the next item.
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(clicks).toEqual({ apple: 0, banana: 1, cherry: 1 });
  });

  test('the items of a disabled root have `aria-disabled`, and a press calls no click listener and selects nothing', async () => {
    const clicks: Record<string, number> = {};
    await mountStatic({
      root: { defaultOpen: true, disabled: true },
      itemProps: countedClicks(clicks, ['apple']),
    });
    await opened(popup);
    expect(item('apple')).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(item('apple'), { force: true });
    await settle();
    expect(clicks.apple).toBe(0);
    expect(input().value).toBe('');
  });
});

describe.skipIf(server.browser !== 'chromium')('a touch', () => {
  test('a tap on an item selects it and keeps the focus on the input', async () => {
    await mountStatic();
    await userEvent.click(input());
    await opened(popup);
    expect(document.activeElement).toBe(input());
    const point = clientCenter(item('banana'));
    const at = { x: point.clientX, y: point.clientY };
    await touchDrag(at, at, 0);
    await waitFor(() => expect(input().value).toBe('banana'));
    expect(document.activeElement).toBe(input());
  });
});

describe('an item that is a link', () => {
  test('an `<a>` with no `href` selects and closes as an item', async () => {
    await mountStatic({ root: { defaultOpen: true }, itemProps: { apple: { as: 'a' } } });
    await opened(popup);
    expect(item('apple').localName).toBe('a');
    await userEvent.click(item('apple'));
    await waitFor(() => expect(input().value).toBe('apple'));
    await closed(popup);
  });
});

describe('a virtualized list', () => {
  test.each([false, true])(
    'a press and the keys select the filtered item (index given: %s)',
    async (indexed) => {
      const first = mount(ComboboxVirtualized, { indexed });
      await nextTick();
      await userEvent.click(input());
      await opened(popup);
      await userEvent.type(input(), 'f');
      await waitFor(() => expect(byTestId('item-one')).toBe(null));
      await userEvent.click(item('five'));
      await waitFor(() => expect(input().value).toBe('five'));
      await closed(popup);
      first.unmount();
      mount(ComboboxVirtualized, { indexed });
      await nextTick();
      await userEvent.click(input());
      await opened(popup);
      await userEvent.type(input(), 'f');
      await waitFor(() => expect(byTestId('item-one')).toBe(null));
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await waitFor(() => expect(input().value).toBe('four'));
      await closed(popup);
    },
  );

  test('a window of the items with no index gets the places of its items in the filtered items', async () => {
    const highlights: number[] = [];
    mount(ComboboxVirtualized, {
      from: 2,
      to: 4,
      root: {
        defaultOpen: true,
        onItemHighlighted: (_: unknown, details: ComboboxRootHighlightEventDetails) =>
          highlights.push(details.index),
      },
    });
    await opened(popup);
    await userEvent.hover(item('three'));
    await userEvent.hover(item('four'));
    await waitFor(() => expect(highlights).toEqual([2, 3]));
  });
});

describe('a virtualized list of reactive items', () => {
  test.each([false, true])(
    'a key highlights the item whose value is the plain object, with one event (index given: %s)',
    async (indexed) => {
      const highlights: number[] = [];
      mount(ComboboxVirtualized, {
        indexed,
        plain: true,
        root: {
          items: reactive([{ label: 'one' }, { label: 'two' }]),
          onItemHighlighted: (_: unknown, details: ComboboxRootHighlightEventDetails) =>
            highlights.push(details.index),
        },
      });
      await nextTick();
      await userEvent.click(input());
      await opened(popup);
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      const second = () => popup()!.querySelectorAll('[role="option"]')[1];
      await waitFor(() => expect(second()).toHaveAttribute('data-highlighted'));
      await settle();
      expect(highlights).toEqual([0, 1]);
    },
  );
});

describe('`autoHighlight` in a virtualized list', () => {
  const highlighted = () => document.querySelector('[data-highlighted]')?.textContent?.trim();

  async function mountResults(window: Props = {}) {
    const highlights: string[] = [];
    const root = reactive<Props>({
      autoHighlight: true,
      filter: null,
      items: ['one', 'two', 'three'],
      onItemHighlighted: (value: unknown, details: ComboboxRootHighlightEventDetails) =>
        highlights.push(`${String(value)} ${details.index}`),
    });
    mount(ComboboxVirtualized, { root, ...window });
    await nextTick();
    input().focus();
    await userEvent.keyboard('o');
    await opened(popup);
    return { root, highlights };
  }

  test('the first new result gets the highlight that no user made; a key highlight stays on its item', async () => {
    const { root } = await mountResults();
    await waitFor(() => expect(highlighted()).toBe('one'));
    root.items = ['zero', 'one', 'two', 'three'];
    await waitFor(() => expect(highlighted()).toBe('zero'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe('one'));
    root.items = ['ten', 'zero', 'one', 'two', 'three'];
    await waitFor(() => expect(item('ten')).not.toBe(null));
    await settle();
    expect(highlighted()).toBe('one');
  });

  test('a window that starts after the first value gives the event of the first value and highlights no other item', async () => {
    const { highlights } = await mountResults({ from: 1 });
    await waitFor(() => expect(highlights).toEqual(['one 0']));
    expect(highlighted()).toBe(undefined);
  });
});

describe('the `index` of an item', () => {
  test('a hover moves the highlight in a list that is not virtualized', async () => {
    await mountStatic({
      indexes: true,
      root: { defaultOpen: true, autoHighlight: true, items: ['apple', 'banana', 'cherry'] },
    });
    await opened(popup);
    await userEvent.hover(item('banana'));
    await waitFor(() => expect(item('banana')).toHaveAttribute('data-highlighted'));
    await userEvent.hover(item('cherry'));
    await waitFor(() => expect(item('cherry')).toHaveAttribute('data-highlighted'));
    expect(item('banana')).not.toHaveAttribute('data-highlighted');
  });
});
