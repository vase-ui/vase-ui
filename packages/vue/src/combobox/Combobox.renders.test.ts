import { describe, expect, inject, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import ComboboxRenders from '../../test/fixtures/ComboboxRenders.vue';
import { mount } from '../../test/render';
import { waitFor } from '../../test/waitFor';

// A highlight step renders only the items whose highlight changes (discussion #665). Each part
// renders only for a change of what it shows. A count reads the scope of its slot, where the part
// gives one. A virtual DOM part calls its slot again at each render. A Vapor part keeps an object
// of the scope while its values stay the same. Only the virtual DOM calls the slot again for
// each item that a filter keeps with no state change.

function counter() {
  const renders: Record<string, number> = {};
  return {
    renders,
    count(part: string) {
      renders[part] = (renders[part] ?? 0) + 1;
      return '';
    },
    reset() {
      for (const part of Object.keys(renders)) delete renders[part];
    },
  };
}

async function openList(root: Record<string, unknown> = {}) {
  const spy = counter();
  mount(ComboboxRenders, { count: spy.count, root });
  await nextTick();
  const input = document.querySelector<HTMLInputElement>('[data-testid="input"]')!;
  await userEvent.click(input);
  await waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(300));
  await new Promise((resolve) => setTimeout(resolve, 50));
  spy.reset();
  return spy;
}

let collatorCaseRuns = 0;

describe('the renders', () => {
  test('20 steps of the highlight over 300 items render 39 items and 20 inputs, and no other part', async () => {
    const spy = await openList();
    for (let step = 0; step < 20; step += 1) {
      await userEvent.keyboard('{ArrowDown}');
      await nextTick();
    }
    await waitFor(() =>
      expect(document.querySelector('[data-highlighted]')).toHaveTextContent('Item 19'),
    );
    expect(spy.renders).toEqual({ item: 39, input: 20 });
  });

  test('a pointer that moves to items in and out of the view renders at most two items for each move', async () => {
    const spy = await openList();
    // The view shows items 0 to 9. A hover of an item out of the view scrolls the list to it.
    for (const index of [0, 1, 9, 10, 11, 2, 1, 0]) {
      spy.reset();
      await userEvent.hover(page.getByTestId(`Item ${index}`));
      await nextTick();
      expect(spy.renders.item ?? 0).toBeLessThanOrEqual(2);
    }
  });

  test('a key that keeps the same filtered items renders no item and no list', async () => {
    const spy = await openList();
    // Each item contains the letter.
    await userEvent.keyboard('i');
    await nextTick();
    expect(spy.renders.item).toBe(undefined);
    expect(spy.renders.list).toBe(undefined);
  });

  test.runIf(inject('app') === 'vdom')(
    'a filter that removes most items renders each item it keeps once',
    async () => {
      const spy = await openList();
      await userEvent.keyboard('9');
      await nextTick();
      const items = document.querySelectorAll('[role="option"]');
      expect(items).toHaveLength(57);
      expect(spy.renders.item).toBe(items.length);
    },
  );

  // In Chromium, a comparison of two siblings walks their siblings. A sort of the items with this
  // comparison then costs more than the square of the count of items.
  test('a highlight step and a filter key compare the order of no two elements', async () => {
    await openList();
    const compare = vi.spyOn(Node.prototype, 'compareDocumentPosition');
    try {
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await waitFor(() =>
        expect(document.querySelector('[data-highlighted]')).toHaveTextContent('Item 1'),
      );
      await userEvent.keyboard('9');
      await waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(57));
      expect(compare).not.toHaveBeenCalled();
    } finally {
      compare.mockRestore();
    }
  });

  test('a mount with no text makes no collator, and the first typed text makes one', async () => {
    const collator = vi.spyOn(Intl, 'Collator');
    try {
      // The filter of a locale stays for the page, so each run takes a locale that no run took.
      // The collator ignores a private use subtag.
      collatorCaseRuns += 1;
      mount(ComboboxRenders, {
        count: () => '',
        root: { locale: `de-CH-x-run${collatorCaseRuns}` },
      });
      await nextTick();
      expect(collator).not.toHaveBeenCalled();
      await userEvent.click(document.querySelector<HTMLInputElement>('[data-testid="input"]')!);
      await userEvent.keyboard('9');
      await waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(57));
      expect(collator).toHaveBeenCalled();
    } finally {
      collator.mockRestore();
    }
  });

  test('an open by ArrowDown over 300 items checks the visibility of the first item only', async () => {
    mount(ComboboxRenders, { count: () => '' });
    await nextTick();
    document.querySelector<HTMLInputElement>('[data-testid="input"]')!.focus();
    const read = vi.spyOn(Element.prototype, 'checkVisibility');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(document.querySelector('[data-highlighted]')).toHaveTextContent('Item 0'),
      );
      await nextTick();
      const first = document.querySelector('[role="option"]');
      expect(new Set(read.mock.contexts)).toEqual(new Set([first]));
    } finally {
      read.mockRestore();
    }
  });

  test('a highlight step over 300 items checks the visibility of the next item, and of the items up to it for the index of its event', async () => {
    await openList();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(document.querySelector('[data-highlighted]')).toHaveTextContent('Item 0'),
    );
    await nextTick();
    const read = vi.spyOn(Element.prototype, 'checkVisibility');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(document.querySelector('[data-highlighted]')).toHaveTextContent('Item 1'),
      );
      await nextTick();
      expect(read).toHaveBeenCalledTimes(3);
    } finally {
      read.mockRestore();
    }
  });

  test('a highlight step over 300 items reads no element after the next item', async () => {
    await openList();
    const highlighted = () => document.querySelector('[data-highlighted]');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Item 0'));
    await nextTick();
    const read: Node[] = [];
    const steps = (['nextNode', 'previousNode'] as const).map((step) => {
      const original = TreeWalker.prototype[step];
      return vi.spyOn(TreeWalker.prototype, step).mockImplementation(function (this: TreeWalker) {
        const node = original.call(this);
        if (node) read.push(node);
        return node;
      });
    });
    const walk = vi.spyOn(Element.prototype, 'getElementsByTagName');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(highlighted()).toHaveTextContent('Item 1'));
      await nextTick();
      expect(walk).not.toHaveBeenCalled();
    } finally {
      for (const step of steps) step.mockRestore();
      walk.mockRestore();
    }
    const next = document.querySelector('[data-testid="Item 1"]')!;
    const after = read.filter(
      (node) => next.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(read).not.toEqual([]);
    expect(after).toEqual([]);
  });

  test('a pointer move to the next item over 300 items checks the visibility of the items up to it only', async () => {
    await openList();
    const highlighted = () => document.querySelector('[data-highlighted]');
    await userEvent.hover(page.getByTestId('Item 3'));
    await waitFor(() => expect(highlighted()).toHaveTextContent('Item 3'));
    await nextTick();
    const read = vi.spyOn(Element.prototype, 'checkVisibility');
    try {
      await userEvent.hover(page.getByTestId('Item 4'));
      await waitFor(() => expect(highlighted()).toHaveTextContent('Item 4'));
      await nextTick();
      const items = read.mock.contexts.filter(
        (context) => context instanceof Element && context.matches('[role="option"]'),
      );
      const upToNext = [0, 1, 2, 3, 4].map((index) =>
        document.querySelector(`[data-testid="Item ${index}"]`),
      );
      expect(new Set(items)).toEqual(new Set(upToNext));
    } finally {
      read.mockRestore();
    }
  });

  test('a pick renders only the item whose selected state changed', async () => {
    const spy = await openList({ multiple: true });
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await nextTick();
    spy.reset();
    await userEvent.keyboard('{Enter}');
    await nextTick();
    expect(spy.renders.item).toBe(1);
  });
});
