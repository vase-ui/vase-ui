import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { commands, server, userEvent } from 'vitest/browser';
import { effectScope, nextTick, reactive, shallowRef, watchEffect } from 'vue';
import ComboboxGrid from '../../test/fixtures/ComboboxGrid.vue';
import ListFixture from '../../test/fixtures/ListFixture.vue';
import { useList, type List } from './list';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

type Item = {
  key: string;
  text?: string;
  disabled?: boolean;
  native?: boolean;
  hidden?: boolean;
  invisible?: boolean;
  link?: boolean;
  absent?: boolean;
};

const item = (key: string) => document.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
const container = () => document.querySelector<HTMLElement>('[data-testid="container"]')!;
const highlighted = () =>
  document.querySelector('[data-highlighted]')?.getAttribute('data-key') ?? null;

async function mountList(props: Record<string, unknown>) {
  const result = mount(ListFixture, props);
  await nextTick();
  await nextTick();
  return result;
}

const keys = (...names: string[]) => names.map((key) => ({ key }));

describe('the order', () => {
  test('follows the document after a `v-for` change, and leaves out a hidden and a native disabled item', async () => {
    const items = reactive<Item[]>(keys('a', 'b', 'c', 'd'));
    await mountList({ items });
    container().focus();
    items.reverse();
    await nextTick();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('d'));
    items.splice(1, 2, { key: 'c', hidden: true }, { key: 'b', native: true, disabled: true });
    await nextTick();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('a'));
  });

  test('leaves out an item that `visibility: hidden` hides, as an item with `hidden`', async () => {
    await mountList({ items: [{ key: 'a', invisible: true }, { key: 'b' }, { key: 'c' }] });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('b'));
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(item('c'));
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(item('b'));
  });

  test('an item that its part disabled keeps the highlight', async () => {
    await mountList({ items: [{ key: 'a' }, { key: 'b', disabled: true }] });
    container().focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(document.activeElement).toBe(item('b'));
  });

  test('the highlight goes when its item leaves, with the reason `none`', async () => {
    const log: string[] = [];
    const items = reactive<Item[]>(keys('a', 'b'));
    await mountList({ items, onHighlight: (entry: string) => log.push(entry) });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    items.splice(0, 1);
    await waitFor(() => expect(log.at(-1)).toBe('none none'));
    expect(highlighted()).toBe(null);
  });

  test('the highlight goes when its item renders another element', async () => {
    const log: string[] = [];
    const items = reactive<Item[]>(keys('a', 'b'));
    await mountList({ items, onHighlight: (entry: string) => log.push(entry) });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(log.at(-1)).toBe('a keyboard'));
    items[0]!.link = true;
    await waitFor(() => expect(log.at(-1)).toBe('none none'));
    expect(highlighted()).toBe(null);
  });
});

describe('the index', () => {
  const entryOf = (list: List, key: string) => list.itemAt(item(key))!;

  test('follows the document after a keyed reorder', async () => {
    const items = reactive<Item[]>(keys('a', 'b', 'c', 'd'));
    const { exposed } = await mountList({ items });
    const { list } = exposed;
    const [a, c] = [entryOf(list, 'a'), entryOf(list, 'c')];
    expect([list.indexOf(a), list.indexOf(c)]).toEqual([0, 2]);
    items.reverse();
    await nextTick();
    expect(entryOf(list, 'a')).toBe(a);
    expect([list.indexOf(a), list.indexOf(c)]).toEqual([3, 1]);
  });

  test('counts no hidden, invisible or native disabled item, and an item that hides has none', async () => {
    const items = reactive<Item[]>([
      { key: 'a' },
      { key: 'h', hidden: true },
      { key: 'v', invisible: true },
      { key: 'n', native: true, disabled: true },
      { key: 'b' },
    ]);
    const { exposed } = await mountList({ items });
    const { list } = exposed;
    const [a, b] = [entryOf(list, 'a'), entryOf(list, 'b')];
    expect(list.indexOf(b)).toBe(1);
    items[0]!.hidden = true;
    await nextTick();
    expect([list.indexOf(a), list.indexOf(b)]).toEqual([-1, 0]);
  });

  test('an item that left has none, also while its element stays in the document, as in a leave transition', async () => {
    const items = reactive<Item[]>(keys('a', 'b'));
    const { exposed } = await mountList({ items });
    const b = entryOf(exposed.list, 'b');
    items.pop();
    await nextTick();
    container().append(b.element);
    expect(exposed.list.indexOf(b)).toBe(-1);
  });

  test('an item out of the container counts in the order of the document, also one that comes later', async () => {
    const before = reactive<Item[]>([]);
    const { exposed } = await mountList({ items: keys('a', 'b'), before });
    const { list } = exposed;
    const b = entryOf(list, 'b');
    expect(list.indexOf(b)).toBe(1);
    before.push({ key: 'x' });
    await nextTick();
    expect([list.indexOf(entryOf(list, 'x')), list.indexOf(b)]).toEqual([0, 2]);
  });

  test('releases the options when the container leaves before or after the next tick', async () => {
    const element = shallowRef<HTMLElement | null>(null);
    const scope = effectScope();
    onTestFinished(() => scope.stop());
    const list = scope.run(() =>
      useList({ container: () => element.value, orientation: () => 'vertical', loop: () => true }),
    )!;
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    onTestFinished(() => observe.mockRestore());

    async function mountAndRemove(waitForWatcher: boolean) {
      const box = document.body.appendChild(document.createElement('div'));
      element.value = box;
      const options = Array.from({ length: 100 }, () => ({
        element: box.appendChild(document.createElement('div')),
        disabled: false,
        label: undefined,
      }));
      const remove = options.map((option) => list.add(option));
      try {
        if (waitForWatcher) await nextTick();
        expect(list.indexOf(options[1])).toBe(1);
        return options.map((option) => new WeakRef(option.element));
      } finally {
        box.remove();
        for (const unregister of remove) unregister();
        element.value = null;
      }
    }

    const early = await mountAndRemove(false);
    await nextTick();
    expect(list.empty).toBe(true);
    expect(observe).not.toHaveBeenCalled();

    const settled = await mountAndRemove(true);
    await nextTick();
    expect(list.empty).toBe(true);
    expect(observe).toHaveBeenCalledTimes(1);
    observe.mockClear();
    // WebKit can keep a detached tree through a forced collection.
    if (server.browser !== 'webkit') {
      await commands.collectGarbage();
      expect([...early, ...settled].filter((option) => option.deref())).toHaveLength(0);
    }
  });

  test('only the container with a cleanup has an observer', async () => {
    const { exposed } = await mountList({ items: keys('a', 'b') });
    const { list } = exposed;
    const b = entryOf(list, 'b');
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    onTestFinished(() => {
      observe.mockRestore();
      disconnect.mockRestore();
    });
    expect(list.indexOf(b)).toBe(1);
    exposed.outer = true;
    expect(list.indexOf(b)).toBe(1);
    expect(observe).toHaveBeenCalledTimes(1);
    await nextTick();
    expect(disconnect.mock.contexts).toContain(observe.mock.contexts[0]);
    expect(list.indexOf(b)).toBe(1);
    expect(observe).toHaveBeenCalledTimes(2);
  });

  test('a change of content without an item keeps the containment check before and after delivery', async () => {
    const { exposed } = await mountList({ items: keys('a', 'b', 'c') });
    const { list } = exposed;
    const b = entryOf(list, 'b');
    expect(list.indexOf(b)).toBe(1);
    const contains = vi.spyOn(container(), 'contains');
    onTestFinished(() => contains.mockRestore());
    for (const deliver of [false, true]) {
      const marker = document.createElement('span');
      marker.append(document.createElement('i'));
      item('a').append('text', document.createComment('marker'), marker);
      item('a').replaceChildren();
      if (deliver) await nextTick();
      expect(list.indexOf(b)).toBe(1);
      expect(contains).not.toHaveBeenCalled();
    }
  });

  test('a move out of the container and back changes the index before the next tick', async () => {
    const { exposed } = await mountList({ items: keys('a', 'b', 'x') });
    const { list } = exposed;
    const b = entryOf(list, 'b');
    expect(list.indexOf(b)).toBe(1);
    container().before(item('x'));
    expect(list.indexOf(b)).toBe(2);
    container().append(item('x'));
    const walk = vi.spyOn(container(), 'getElementsByTagName');
    onTestFinished(() => walk.mockRestore());
    expect(list.indexOf(b)).toBe(1);
    expect(walk).not.toHaveBeenCalled();
  });

  test('the index needs no full walk after the only item outside the container leaves', async () => {
    const before = reactive(keys('x'));
    const { exposed } = await mountList({ items: keys('a', 'b'), before });
    const { list } = exposed;
    const b = entryOf(list, 'b');
    expect(list.indexOf(b)).toBe(2);
    before.pop();
    await nextTick();
    const walk = vi.spyOn(container(), 'getElementsByTagName');
    onTestFinished(() => walk.mockRestore());
    expect(list.indexOf(b)).toBe(1);
    expect(walk).not.toHaveBeenCalled();
  });

  test('a new container that does not hold each item gives the order of the document', async () => {
    const { exposed } = await mountList({ items: keys('a', 'b'), before: keys('x') });
    exposed.outer = true;
    await nextTick();
    const b = entryOf(exposed.list, 'b');
    expect(exposed.list.indexOf(b)).toBe(2);
    exposed.outer = false;
    expect(exposed.list.indexOf(b)).toBe(2);
  });
});

describe('the keys', () => {
  test.each([
    { dir: 'ltr', forward: '{ArrowRight}', back: '{ArrowLeft}' },
    { dir: 'rtl', forward: '{ArrowLeft}', back: '{ArrowRight}' },
  ])(
    'a horizontal list moves with the left and right keys in the direction of its element: $dir',
    async ({ dir, forward, back }) => {
      await mountList({ items: keys('a', 'b', 'c'), orientation: 'horizontal', dir, loop: false });
      container().focus();
      await userEvent.keyboard(back);
      expect(document.activeElement).toBe(item('c'));
      await userEvent.keyboard(`${back}${back}${back}`);
      expect(document.activeElement).toBe(item('a'));
      await userEvent.keyboard(forward);
      expect(document.activeElement).toBe(item('b'));
      await userEvent.keyboard(`${forward}${forward}`);
      expect(document.activeElement).toBe(item('c'));
      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(item('c'));
    },
  );

  test('a key with a modifier moves nothing', async () => {
    await mountList({ items: keys('a', 'b') });
    container().focus();
    await userEvent.keyboard('{Control>}{ArrowDown}{/Control}');
    expect(highlighted()).toBe(null);
  });

  test('with `canLeave`, an arrow key at an end removes the highlight, and the next one goes on from the other end', async () => {
    await mountList({ items: keys('a', 'b'), virtual: true, canLeave: true });
    const owner = document.querySelector<HTMLInputElement>('input')!;
    owner.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(highlighted()).toBe('b');
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe(null);
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('a');
    expect(document.activeElement).toBe(owner);
  });

  test('with `canLeave`, an arrow key from a highlighted last item that hides removes the highlight', async () => {
    const items = reactive<Item[]>(keys('a', 'b', 'c'));
    await mountList({ items, virtual: true, canLeave: true });
    document.querySelector<HTMLInputElement>('input')!.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('c');
    items[2]!.hidden = true;
    await nextTick();
    await userEvent.keyboard('{ArrowDown}');
    expect(highlighted()).toBe(null);
  });
});

describe('virtual mode', () => {
  test('a link item is no tab stop, and a press keeps the focus on the owner', async () => {
    await mountList({ items: [{ key: 'a' }, { key: 'l', link: true }], virtual: true });
    const owner = document.querySelector<HTMLInputElement>('input')!;
    expect(item('l')).toHaveAttribute('tabindex', '-1');
    owner.focus();
    await userEvent.click(item('l'), { position: { x: 5, y: 5 } }).catch(() => undefined);
    expect(document.activeElement).toBe(owner);
  });
});

test('an effect that reads `empty` runs again only when the last item leaves', async () => {
  const items = reactive(keys('a', 'b'));
  const { exposed } = await mountList({ items });
  const states: boolean[] = [];
  const stop = watchEffect(() => {
    states.push(exposed.list.empty);
  });
  onTestFinished(stop);
  expect(states).toEqual([false]);

  items.pop();
  await nextTick();
  expect(states).toEqual([false]);
  items.pop();
  await nextTick();
  expect(states).toEqual([false, true]);
});

describe('the work of a step', () => {
  test('a highlight step in 100 items notifies the highlight state of the two items whose highlight changes', async () => {
    let notices = 0;
    const items = Array.from({ length: 100 }, (_, index) => ({ key: `i${index}` }));
    await mountList({ items, onHighlightNotice: () => (notices += 1) });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe('i0'));
    notices = 0;
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe('i3'));
    expect(notices).toBe(6);
  });

  test('a pointer move to the next item in 100 items orders no item', async () => {
    const items = Array.from({ length: 100 }, (_, index) => ({ key: `i${index}` }));
    await mountList({ items });
    await userEvent.hover(item('i0'));
    await waitFor(() => expect(highlighted()).toBe('i0'));
    const walk = vi.spyOn(Element.prototype, 'getElementsByTagName');
    const compare = vi.spyOn(Node.prototype, 'compareDocumentPosition');
    try {
      await userEvent.hover(item('i1'));
      await waitFor(() => expect(highlighted()).toBe('i1'));
      expect(walk).not.toHaveBeenCalled();
      expect(compare).not.toHaveBeenCalled();
    } finally {
      walk.mockRestore();
      compare.mockRestore();
    }
  });

  test('a step from an item in 100 items reads the next item only', async () => {
    const items = Array.from({ length: 100 }, (_, index) => ({ key: `i${index}` }));
    await mountList({ items });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlighted()).toBe('i0'));
    const read = vi.spyOn(Element.prototype, 'checkVisibility');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(highlighted()).toBe('i1'));
      expect(read).toHaveBeenCalledTimes(1);
    } finally {
      read.mockRestore();
    }
  });
});

describe('the keys that the list does not use', () => {
  test('an arrow key moves the highlight and prevents its default; a key of a composition and a key in an empty list do nothing', async () => {
    await mountList({ items: keys('a', 'b') });
    container().focus();
    const down = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    container().dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    await nextTick();
    expect(highlighted()).toBe('a');
    const composing = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    container().dispatchEvent(composing);
    await nextTick();
    expect(highlighted()).toBe('a');
    expect(composing.defaultPrevented).toBe(false);
  });

  test('an item that renders no element is out of the list', async () => {
    await mountList({ items: [{ key: 'a' }, { key: 'x', absent: true }, { key: 'b' }] });
    container().focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(highlighted()).toBe('b');
  });

  test('an empty list does not prevent an arrow key', async () => {
    await mountList({ items: [] });
    const down = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    container().dispatchEvent(down);
    expect(down.defaultPrevented).toBe(false);
  });
});

describe('the pointer', () => {
  test('a move from the highlighted item to a native disabled item moves the focus to the container', async () => {
    await mountList({
      items: [{ key: 'a' }, { key: 'b', native: true, disabled: true }, { key: 'c' }],
    });
    await userEvent.hover(item('a'));
    await waitFor(() => expect(document.activeElement).toBe(item('a')));
    await userEvent.hover(item('b'));
    await waitFor(() => expect(document.activeElement).toBe(container()));
  });

  test('a move highlights an item and gives it the focus; a scroll under a pointer that rests highlights nothing', async () => {
    await mountList({ items: keys('a', 'b', 'c', 'd', 'e', 'f') });
    await userEvent.hover(item('a'));
    await waitFor(() => expect(document.activeElement).toBe(item('a')));
    container().scrollTop = 60;
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(highlighted()).toBe('a');
  });

  test.runIf(server.browser === 'webkit')(
    'the `pointermove` of WebKit after a scroll under a pointer that rests highlights nothing',
    async () => {
      await mountList({ items: keys('a', 'b', 'c', 'd', 'e', 'f') });
      await userEvent.hover(item('b'));
      await waitFor(() => expect(highlighted()).toBe('b'));
      container().scrollTop = 30;
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(highlighted()).toBe('b');
    },
  );

  // The browser sends `pointerleave` in the task that ends the `:hover` of the item.
  const movedAway = (key: string) => waitFor(() => expect(item(key).matches(':hover')).toBe(false));
  const pointAt = (y: number) => {
    const { left, top } = container().getBoundingClientRect();
    return { coords: { x: left + 20, y: top + y } };
  };

  const text = () => {
    const element = document.createElement('div');
    element.style.height = '90px';
    return element;
  };

  test.each([
    { change: 'a new text', wheel: false },
    { change: 'a scroll by the wheel', wheel: true },
  ])(
    '$change that moves the item away from a pointer that rests keeps the highlight; the next move to no item removes it',
    async ({ wheel }) => {
      await mountList({ items: keys('a', 'b', 'c') });
      container().append(text());
      // The pointer comes on the item at one place and rests at another one.
      await userEvent.pointer(pointAt(35));
      await userEvent.pointer(pointAt(50));
      await waitFor(() => expect(document.activeElement).toBe(item('b')));
      if (wheel) await userEvent.wheel(item('b'), { delta: { y: 60 } });
      else container().prepend(text());
      await movedAway('b');
      expect(highlighted()).toBe('b');
      expect(document.activeElement).toBe(item('b'));
      await userEvent.pointer(pointAt(80));
      await waitFor(() => expect(document.activeElement).toBe(container()));
      expect(highlighted()).toBe(null);
    },
  );

  test('an item that moves away from a pointer with no move since the mount keeps the highlight of a key, also after a move to no item; a move to another item takes it', async () => {
    const first = await mountList({ items: keys('a', 'b') });
    const rest = pointAt(15);
    first.unmount();
    await userEvent.pointer(rest);
    await mountList({ items: keys('a', 'b') });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(item('a').matches(':hover')).toBe(true));
    container().style.paddingTop = '30px';
    await movedAway('a');
    expect(document.activeElement).toBe(item('a'));
    await userEvent.pointer(pointAt(20));
    expect(document.activeElement).toBe(item('a'));
    await userEvent.hover(item('b'));
    await waitFor(() => expect(document.activeElement).toBe(item('b')));
  });

  test('a pointer that moves on the item of a key and then to no item removes the highlight, also when the item moves away between the two moves', async () => {
    await mountList({ items: keys('a', 'b') });
    container().focus();
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.hover(item('a'));
    container().style.paddingTop = '30px';
    await movedAway('a');
    expect(document.activeElement).toBe(item('a'));
    await userEvent.pointer(pointAt(20));
    await waitFor(() => expect(document.activeElement).toBe(container()));
  });

  test('a pointer that leaves the page at its last place removes the highlight', async () => {
    await mountList({ items: keys('a', 'b') });
    await userEvent.hover(item('a'));
    await waitFor(() => expect(highlighted()).toBe('a'));
    let last: PointerEvent | undefined;
    item('a').addEventListener('pointermove', (event) => (last = event));
    await userEvent.pointer(pointAt(20));
    const { clientX, clientY } = last!;
    item('a').dispatchEvent(
      new PointerEvent('pointerleave', { pointerType: 'mouse', clientX, clientY }),
    );
    await nextTick();
    expect(highlighted()).toBe(null);
  });
});

describe('the grid keys', () => {
  const input = () => document.querySelector<HTMLInputElement>('[data-testid="input"]')!;
  const gridItem = (name: string) => document.querySelector(`[data-testid="item-${name}"]`)!;
  const highlightedText = () => document.querySelector('[data-highlighted]')?.textContent?.trim();

  async function mountGrid(props: Record<string, unknown> = {}) {
    mount(ComboboxGrid, props);
    await nextTick();
    input().focus();
  }

  test('with no highlight, ArrowLeft and ArrowRight stay with the input; ArrowDown gives the first item', async () => {
    await mountGrid();
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}');
    expect(highlightedText()).toBe(undefined);
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlightedText()).toBe('a1'));
  });

  test('ArrowRight and ArrowLeft move in the row and on to the next row; ArrowDown and ArrowUp keep the column', async () => {
    await mountGrid();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(highlightedText()).toBe('b1'));
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    await waitFor(() => expect(highlightedText()).toBe('a2'));
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(highlightedText()).toBe('a1'));
    expect(gridItem('a1')).toHaveAttribute('role', 'gridcell');
    expect(gridItem('a1').parentElement).toHaveAttribute('role', 'row');
  });

  test('a shorter row gives its last item', async () => {
    await mountGrid();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{ArrowDown}{ArrowDown}');
    await waitFor(() => expect(highlightedText()).toBe('c2'));
  });

  test('ArrowDown and ArrowUp go on from the other end in the same column, when the input does not take the highlight', async () => {
    await mountGrid({ root: { autoHighlight: true } });
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlightedText()).toBe('a1'));
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    await waitFor(() => expect(highlightedText()).toBe('c2'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlightedText()).toBe('a2'));
  });

  test('in a right-to-left list, ArrowLeft moves forward', async () => {
    await mountGrid({ dir: 'rtl' });
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
    await waitFor(() => expect(highlightedText()).toBe('a2'));
  });
});
