import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick } from 'vue';
import type { MenuFilterProviderChangeEventDetails } from '@vase-ui/vue/menu';
import {
  active,
  highlighted,
  input,
  mountTree,
  openWithKey,
  popup,
  shown,
} from '../../test/menuFilter';
import { waitFor } from '../../test/waitFor';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function leave(props: Record<string, unknown>) {
  const log: string[] = [];
  const { trigger } = await mountTree({
    ...props,
    provider: {
      onValueChange: (value: string, details: MenuFilterProviderChangeEventDetails) =>
        log.push(`"${value}" ${details.reason}`),
    },
    entries: [{ key: 'Apple' }, { key: 'Banana' }],
  });
  await openWithKey(trigger);
  await userEvent.keyboard('b');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(popup()!.getAnimations()).toHaveLength(1));
  for (let frame = 0; frame < 3; frame += 1) await nextFrame();
  return { log, trigger };
}

describe.each([
  { way: 'a `<Transition>`', props: { transition: true } },
  {
    way: 'CSS on `[hidden]` of a kept popup',
    props: { portal: { keepMounted: true }, popup: { class: 'menu-filter-kept' } },
  },
])('a popup that leaves with $way', ({ props }) => {
  test('keeps the query and the items that it shows until the leave ends', async () => {
    const { log } = await leave(props);
    expect(input()).toHaveValue('b');
    expect(shown()).toEqual(['Banana']);
    expect(log).toEqual(['"b" input-change']);
    popup()!.getAnimations()[0]!.finish();
    await waitFor(() => expect(log).toEqual(['"b" input-change', '"" popup-close']));
  });

  test('has the focus on the trigger, takes no focus, and gets no typed text', async () => {
    const { log, trigger } = await leave(props);
    input()!.focus();
    expect(active()).toBe(trigger);
    await userEvent.keyboard('a{End}');
    expect(input()).toHaveValue('b');
    expect(shown()).toEqual(['Banana']);
    expect(log).toEqual(['"b" input-change']);
  });

  test('empties the query one time at an open during the leave, and the key of the open highlights the first item', async () => {
    const { log, trigger } = await leave(props);
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(active()).toBe(input()));
    await waitFor(() => expect(log).toEqual(['"b" input-change', '"" popup-close']));
    await nextTick();
    expect(input()).toHaveValue('');
    expect(shown()).toEqual(['Apple', 'Banana']);
    for (let frame = 0; frame < 3; frame += 1) await nextFrame();
    expect(highlighted()).toBe('Apple');
    expect(log).toHaveLength(2);
  });
});

test('a closed kept menu with `autoHighlight` set to `always` highlights no item when its query empties', async () => {
  const highlights: (string | undefined)[] = [];
  const { trigger } = await mountTree({
    provider: { autoHighlight: 'always' },
    root: {
      onItemHighlighted: (element: HTMLElement | undefined) =>
        highlights.push(element?.getAttribute('data-key') ?? undefined),
    },
    portal: { keepMounted: true },
    popup: { class: 'menu-filter-kept' },
    entries: [{ key: 'Apple' }, { key: 'Banana' }],
  });
  await openWithKey(trigger);
  await userEvent.keyboard('b');
  await waitFor(() => expect(highlighted()).toBe('Banana'));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(popup()!.getAnimations()).toHaveLength(1));
  popup()!.getAnimations()[0]!.finish();
  await waitFor(() => expect(input()).toHaveValue(''));
  await nextTick();
  expect(highlighted()).toBe(null);
  expect(highlights).toEqual(['Apple', 'Banana', undefined]);
});

test('a kept menu with an endless animation empties its query at the close', async () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = `.endless { animation: endless 1s infinite }
    .endless[hidden] { display: block }
    @keyframes endless { to { opacity: 0.5 } }`;
  onTestFinished(() => style.remove());
  const { trigger } = await mountTree({
    portal: { keepMounted: true },
    popup: { class: 'endless' },
    entries: [{ key: 'Apple' }, { key: 'Banana' }],
  });
  await openWithKey(trigger);
  await userEvent.keyboard('b');
  await waitFor(() => expect(shown()).toEqual(['Banana']));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(input()).toHaveValue(''));
});
