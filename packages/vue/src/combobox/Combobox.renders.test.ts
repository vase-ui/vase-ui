import { describe, expect, test, vi } from 'vitest';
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

async function openList(root: Record<string, unknown> = {}, marker = false) {
  const spy = counter();
  mount(ComboboxRenders, { count: spy.count, root, marker });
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

  test('a filter keeps the 57 matches with at most 57 item slot calls, and ArrowDown highlights the first match', async () => {
    const spy = await openList();
    const input = document.querySelector('input')!;
    const matches = Array.from({ length: 300 }, (_, index) => `Item ${index}`).filter((label) =>
      label.includes('9'),
    );
    await userEvent.keyboard('9');
    await nextTick();
    const items = [...document.querySelectorAll('[role="option"]')];
    expect(input).toHaveValue('9');
    expect(items).toHaveLength(57);
    expect(items.map((item) => item.textContent?.trim())).toEqual(matches);
    expect(spy.renders.item ?? 0).toBeLessThanOrEqual(57);
    expect(input).not.toHaveAttribute('aria-activedescendant');

    await userEvent.keyboard('{ArrowDown}');
    await nextTick();
    expect(items[0]).toHaveAttribute('data-highlighted');
    expect(input).toHaveAttribute('aria-activedescendant', items[0]!.id);
  });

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

  test('a second ArrowDown over 300 items checks only the first two options for the highlight and its index', async () => {
    await openList();
    const highlighted = () => document.querySelector('[data-highlighted]');
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(highlighted()).toHaveTextContent('Item 0'));
    await nextTick();
    const [first, next, ...later] = document.querySelectorAll('[role="option"]');
    const visibility = vi.spyOn(Element.prototype, 'checkVisibility');
    const contains = vi.spyOn(Node.prototype, 'contains');
    const forward = vi.spyOn(TreeWalker.prototype, 'nextNode');
    const backward = vi.spyOn(TreeWalker.prototype, 'previousNode');
    const walk = vi.spyOn(Element.prototype, 'getElementsByTagName');
    try {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => expect(highlighted()).toHaveTextContent('Item 1'));
      await nextTick();
      expect(visibility).toHaveBeenCalledTimes(3);
      expect(new Set(visibility.mock.contexts)).toEqual(new Set([first, next]));
      const rest = new Set<Node | null>(later);
      expect(contains.mock.calls.some(([node]) => rest.has(node))).toBe(false);
      expect(walk).not.toHaveBeenCalled();
      const steps = [...forward.mock.results, ...backward.mock.results];
      expect(steps.length).toBeGreaterThan(0);
      for (const { value } of steps) {
        if (value)
          expect(next.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(0);
      }
    } finally {
      forward.mockRestore();
      backward.mockRestore();
      walk.mockRestore();
      contains.mockRestore();
      visibility.mockRestore();
    }
  });

  test('each later ArrowDown checks only nearby options when a v-if marker follows the highlight', async () => {
    await openList({}, true);
    await userEvent.keyboard('{ArrowDown}');
    const list = document.querySelector('[role="listbox"]')!;
    const marker = () => list.querySelector('[data-highlighted] [data-marker]');
    expect(marker()?.parentElement).toHaveTextContent('Item 0');
    const contains = vi.spyOn(list, 'contains');
    try {
      for (const index of [1, 2, 3]) {
        contains.mockClear();
        await userEvent.keyboard('{ArrowDown}');
        expect(marker()?.parentElement).toHaveTextContent(`Item ${index}`);
        const options = contains.mock.calls.filter(
          ([node]) => node instanceof Element && node.matches('[role="option"]'),
        );
        expect(options.length).toBeLessThanOrEqual(2);
      }
    } finally {
      contains.mockRestore();
    }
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
