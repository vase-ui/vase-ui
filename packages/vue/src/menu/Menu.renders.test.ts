import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import MenuRenders from '../../test/fixtures/MenuRenders.vue';
import { highlighted, item, mountTree, openWithKey } from '../../test/menuFilter';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

function counter() {
  const calls: Record<string, number> = {};
  const changes: Record<string, number> = {};
  const last = new Map<string, object>();
  let observers = 0;
  let counts = false;
  const Native = window.MutationObserver;
  window.MutationObserver = class extends Native {
    constructor(callback: MutationCallback) {
      super(callback);
      if (counts) observers += 1;
    }
  };
  onTestFinished(() => {
    window.MutationObserver = Native;
  });
  return {
    calls,
    changes,
    observers: () => observers,
    /** Counts the observers while the function runs. */
    async during(run: () => Promise<void>) {
      counts = true;
      await run();
      counts = false;
    },
    count(part: string, state?: object) {
      calls[part] = (calls[part] ?? 0) + 1;
      if (state && last.get(part) !== state) {
        last.set(part, state);
        changes[part] = (changes[part] ?? 0) + 1;
      }
      return '';
    },
  };
}

describe('the work of an open', () => {
  test('a key on the trigger changes only the first item after mount and makes no observer for an absent fieldset', async () => {
    const spy = counter();
    mount(MenuRenders, { count: spy.count });
    await nextTick();
    document.querySelector<HTMLElement>('[data-testid="trigger"]')!.focus();
    await spy.during(() => userEvent.keyboard('{ArrowDown}'));
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Item 1'));
    for (let frame = 0; frame < 3; frame += 1) await nextFrame();
    expect(document.querySelectorAll('[data-testid="positioner"]')).toHaveLength(1);
    const expectedItems = {
      'Item 1': 2,
      'Item 2': 1,
      'Item 3': 1,
      'Item 4': 1,
      'Item 5': 1,
    };
    expect(spy.changes).toEqual({ positioner: 1, ...expectedItems });
    const { portal, positioner, ...items } = spy.calls;
    expect(items).toEqual(expectedItems);
    // Vapor can update individual bindings without another call to the slot.
    expect(portal).toBeLessThanOrEqual(3);
    expect(positioner).toBeLessThanOrEqual(4);
    // The observer of the layer for a move to another root, that of the focus, and that of the `id`
    // of the popup for the element that owns it. An item with no fieldset around it watches no
    // fieldset.
    expect(spy.observers()).toBe(3);
  });
});

test('a close of a menu of 300 items renders the highlighted item only', async () => {
  const spy = counter();
  mount(MenuRenders, { count: spy.count, items: 300, portal: { keepMounted: true } });
  await nextTick();
  document.querySelector<HTMLElement>('[data-testid="trigger"]')!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(document.activeElement).toHaveTextContent('Item 1'));
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(document.activeElement).toHaveTextContent('Item 2'));
  const before = { ...spy.calls };
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.querySelector('[role="menu"]')).toHaveAttribute('hidden'));
  for (let frame = 0; frame < 3; frame += 1) await nextFrame();
  const rendered = Object.keys(spy.calls).filter(
    (part) => part.startsWith('Item') && spy.calls[part] !== before[part],
  );
  expect(rendered).toEqual(['Item 2']);
  expect(spy.calls['Item 2']).toBe(before['Item 2']! + 1);
});

test('content that reads `state.open` of the popup renders at a close', async () => {
  mount(MenuRenders, { count: () => '', readsOpen: true, portal: { keepMounted: true } });
  await nextTick();
  document.querySelector<HTMLElement>('[data-testid="trigger"]')!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(document.querySelector('output')).toHaveTextContent('true'));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.querySelector('output')).toHaveTextContent('false'));
});

test('an arrow step from one item to the next needs no full walk of the menu', async () => {
  mount(MenuRenders, { count: () => '' });
  await nextTick();
  document.querySelector<HTMLElement>('[data-testid="trigger"]')!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(document.activeElement).toHaveTextContent('Item 1'));
  const walk = vi.spyOn(document.querySelector('[role="menu"]')!, 'getElementsByTagName');
  onTestFinished(() => walk.mockRestore());
  await userEvent.keyboard('{ArrowDown}');
  expect(document.activeElement).toHaveTextContent('Item 2');
  expect(walk).not.toHaveBeenCalled();
});

describe('the work of a filter', () => {
  test('a typed text over 300 items checks the visibility of the items up to the first item that shows', async () => {
    const { trigger } = await mountTree({
      provider: { autoHighlight: true },
      entries: Array.from({ length: 300 }, (_, index) => ({ key: `Item ${index}` })),
    });
    await openWithKey(trigger);
    const read = vi.spyOn(Element.prototype, 'checkVisibility');
    try {
      await userEvent.keyboard('2');
      await waitFor(() => expect(highlighted()).toBe('Item 2'));
      await nextTick();
      const items = read.mock.contexts.filter(
        (context) => context instanceof Element && context.matches('[role="menuitem"]'),
      );
      expect(new Set(items)).toEqual(new Set(['Item 0', 'Item 1', 'Item 2'].map(item)));
    } finally {
      read.mockRestore();
    }
  });
});
