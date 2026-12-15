import { describe, expect, inject, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import MenuRenders from '../../test/fixtures/MenuRenders.vue';
import { highlighted, item, mountTree, openWithKey } from '../../test/menuFilter';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Counts the renders of each part, and the `MutationObserver` objects that the page makes. */
function counter() {
  const renders: Record<string, number> = {};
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
    renders,
    observers: () => observers,
    /** Counts the observers while the function runs. */
    async during(run: () => Promise<void>) {
      counts = true;
      await run();
      counts = false;
    },
    count(part: string) {
      renders[part] = (renders[part] ?? 0) + 1;
      return '';
    },
  };
}

// These counts need virtual DOM renders because Vapor updates each binding separately
// (https://github.com/vuejs/core/blob/v3.6.0-rc.19/packages/runtime-vapor/src/renderEffect.ts).
describe.runIf(inject('app') === 'vdom')('the work of an open', () => {
  test('a key on the trigger renders each part only for a change, and makes no observer for a fieldset that is not there', async () => {
    const spy = counter();
    mount(MenuRenders, { count: spy.count });
    await nextTick();
    document.querySelector<HTMLElement>('[data-testid="trigger"]')!.focus();
    await spy.during(() => userEvent.keyboard('{ArrowDown}'));
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Item 1'));
    for (let frame = 0; frame < 3; frame += 1) await nextFrame();
    // The positioner renders at its mount, for its element, for the size variables and for the
    // place. The first frames give no other place. The portal renders at the open, for the popup
    // and for the hole of its fixed element at the trigger. The popup shows one update after its
    // mount, and renders its items in the update after that. Each item renders once, and the first
    // item once more for its highlight.
    expect(spy.renders).toEqual({ portal: 3, positioner: 4, item: 6 });
    // The observer of the layer for a move to another root, that of the focus, and that of the `id`
    // of the popup for the element that owns it. An item with no fieldset around it watches no
    // fieldset.
    expect(spy.observers()).toBe(3);
  });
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
