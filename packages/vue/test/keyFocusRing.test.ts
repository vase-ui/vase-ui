// The focus that a key moves, itself or through its click, after a press. An older WebKit gives such
// a focus no ring without `focusVisible: true`, and the browsers of the tests do, so each case reads
// the option.
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { Component } from 'vue';
import type { UseToastManagerReturnValue } from '@vase-ui/vue/toast';
import CalendarParts from './fixtures/CalendarParts.vue';
import ComboboxChipScene from './fixtures/ComboboxChipScene.vue';
import NavigationMenuParts from './fixtures/NavigationMenuParts.vue';
import RadioChoices from './fixtures/RadioChoices.vue';
import ResizableLayout from './fixtures/ResizableLayout.vue';
import TabsParts from './fixtures/TabsParts.vue';
import TimePickerParts from './fixtures/TimePickerParts.vue';
import ToastParts from './fixtures/ToastParts.vue';
import ToggleGroupParts from './fixtures/ToggleGroupParts.vue';
import ToolbarParts from './fixtures/ToolbarParts.vue';
import { mount, settle } from './render';
import { panelsAndHandles } from './resizable';
import { waitFor } from './waitFor';

interface Family {
  name: string;
  fixture: Component;
  props?: Record<string, unknown>;
  /** The selector of the element that gets the press, when it is not `from`. */
  press?: string;
  /** The selector of the element that gets the press, and then the key. */
  from: string;
  key: string;
  /** The selector of the element that the key gives the focus to. */
  to: string;
}

const items = [{ key: 'a' }, { key: 'b' }];
const calendar = { today: Temporal.PlainDate.from('2026-11-18'), locale: 'en-US' };
const outsideDays = { ...calendar, showOutsideDays: true };
// With no transition, the two pages share the week of the day, and its button keeps the focus.
const slide = { transition: 'calendar-slide', transitionMode: 'out-in' };
const dayButton = (date: string) => `[data-date="${date}"] button`;
const chips = { root: { defaultValue: ['apple', 'banana'] }, layout: 'before' };
const panes = {
  spec: {
    parts: panelsAndHandles('p', 'q').map((each) => ({
      ...each,
      controls: { p: ['a'], q: ['b'] }[each.key] ?? [],
    })),
  },
};

const families: Family[] = [
  {
    name: 'Tabs',
    fixture: TabsParts,
    props: { tabs: items },
    from: '[role=tab][data-key=a]',
    key: 'ArrowRight',
    to: '[role=tab][data-key=b]',
  },
  {
    name: 'RadioGroup',
    fixture: RadioChoices,
    props: { items },
    from: '#a',
    key: 'ArrowDown',
    to: '#b',
  },
  {
    name: 'Toolbar',
    fixture: ToolbarParts,
    props: { items },
    from: '#a',
    key: 'ArrowRight',
    to: '#b',
  },
  {
    name: 'ToggleGroup',
    fixture: ToggleGroupParts,
    props: { items },
    from: '#a',
    key: 'ArrowRight',
    to: '#b',
  },
  {
    name: 'NavigationMenu',
    fixture: NavigationMenuParts,
    from: '[data-testid=trigger-one]',
    key: 'ArrowRight',
    to: '[data-testid=trigger-two]',
  },
  {
    name: 'TimePicker.Column',
    fixture: TimePickerParts,
    props: {
      root: { locale: 'en-US', defaultOpen: true, closeOnSelect: false },
      parts: ['hour'],
    },
    from: '[data-testid=hour] [role=option]:nth-child(2)',
    key: 'ArrowDown',
    to: '[data-testid=hour] [role=option]:nth-child(3)',
  },
  {
    name: 'Calendar, a day',
    fixture: CalendarParts,
    props: { root: calendar },
    from: dayButton('2026-11-18'),
    key: 'ArrowRight',
    to: dayButton('2026-11-19'),
  },
  {
    name: 'Calendar, a day of a grid that mounts after a leave',
    fixture: CalendarParts,
    props: { root: calendar, transition: 'calendar-slide', transitionMode: 'out-in' },
    from: dayButton('2026-11-18'),
    key: 'PageDown',
    to: dayButton('2026-12-18'),
  },
  {
    name: 'Calendar, a month',
    fixture: CalendarParts,
    props: {
      root: { ...calendar, defaultValue: Temporal.PlainYearMonth.from('2026-10') },
      views: true,
    },
    from: '[data-month="2026-10"]',
    key: 'ArrowRight',
    to: '[data-month="2026-11"]',
  },
  {
    name: 'Calendar, Enter on a day outside the month',
    fixture: CalendarParts,
    props: { root: outsideDays, ...slide },
    press: '#before',
    from: dayButton('2026-12-01'),
    key: 'Enter',
    to: `${dayButton('2026-12-01')}:not([data-outside-month])`,
  },
  {
    name: 'Calendar, Space on a day outside the month that is no button element',
    fixture: CalendarParts,
    props: { root: outsideDays, dayButton: { as: 'div' }, ...slide },
    press: '#before',
    from: '[data-date="2026-12-01"] [role=button]',
    key: ' ',
    to: '[data-date="2026-12-01"] [role=button]:not([data-outside-month])',
  },
  {
    name: 'Calendar, Enter on a month',
    fixture: CalendarParts,
    props: { root: { ...calendar, defaultView: 'month' }, views: true },
    press: '#before',
    from: '[data-month="2026-10"]',
    key: 'Enter',
    to: '[data-date^="2026-10"] button[tabindex="0"]',
  },
  {
    name: 'Calendar, Enter on a year',
    fixture: CalendarParts,
    props: { root: { ...calendar, defaultView: 'year' }, views: true },
    press: '#before',
    from: '[data-year="2025"]',
    key: 'Enter',
    to: '[data-month^="2025"][tabindex="0"]',
  },
  {
    name: 'Combobox.Chip, an arrow key',
    fixture: ComboboxChipScene,
    props: chips,
    from: '[data-testid=chip-apple]',
    key: 'ArrowRight',
    to: '[data-testid=chip-banana]',
  },
  {
    name: 'Combobox.Chip, Delete',
    fixture: ComboboxChipScene,
    props: chips,
    from: '[data-testid=chip-apple]',
    key: 'Delete',
    to: '[data-testid=chip-banana]',
  },
  {
    name: 'Resizable, F6',
    fixture: ResizableLayout,
    props: panes,
    from: '#a',
    key: 'F6',
    to: '#b',
  },
  {
    name: 'Resizable, F6 from the last panel',
    fixture: ResizableLayout,
    props: panes,
    from: '#b',
    key: 'F6',
    to: '#a',
  },
  {
    name: 'Toast, F6',
    fixture: ToastParts,
    from: '#toast-before',
    key: 'F6',
    to: '[data-testid=viewport]',
  },
  {
    name: 'Toast, Escape',
    fixture: ToastParts,
    from: '[data-id=b]',
    key: 'Escape',
    to: '[data-id=a]',
  },
];

/** Records the element and the `focusVisible` of each call of `focus()`. */
function recordFocus() {
  const calls: { element: HTMLElement; ring: boolean | undefined }[] = [];
  const focus = HTMLElement.prototype.focus;
  const spy = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
    this: HTMLElement,
    options?: FocusOptions,
  ) {
    calls.push({ element: this, ring: options?.focusVisible });
    focus.call(this, options);
  });
  onTestFinished(() => spy.mockRestore());
  return calls;
}

test.each(families)(
  '$name: a press gives no ring, and then a key gives it to the item that it reaches',
  async ({ fixture, props, press = null, from, key, to }) => {
    const { exposed } = mount(fixture, props);
    await nextTick();
    if (fixture === ToastParts) {
      const manager = exposed.manager as UseToastManagerReturnValue;
      for (const id of ['a', 'b']) manager.add({ id, title: id, timeout: 0 });
    }
    await waitFor(() => expect(document.querySelector(from)).not.toBe(null));
    await settle();
    const calls = recordFocus();
    const start = document.querySelector<HTMLElement>(from)!;
    await userEvent.click(press ? document.querySelector(press)! : start);
    await settle();
    expect(calls.filter((call) => call.ring)).toEqual([]);
    // WebKit on macOS gives a pressed button no focus, and a press on a chip focuses the input.
    if (document.activeElement !== start) start.focus();
    // The calendar focuses its new tab stop again after a focus.
    await settle();
    calls.length = 0;
    await userEvent.keyboard(`{${key}}`);
    const target = () => document.querySelector<HTMLElement>(to);
    await waitFor(() => {
      expect(document.activeElement).toBe(target());
      expect(calls.find((call) => call.element === target())?.ring).toBe(true);
    });
    expect(target()!.matches(':focus-visible')).toBe(true);
  },
);

test('Calendar: a press on the button of the next page gives the day that takes the focus no ring', async () => {
  mount(CalendarParts, { root: calendar });
  await nextTick();
  await userEvent.click(document.querySelector(dayButton('2026-11-18'))!);
  await userEvent.keyboard('{ArrowRight}');
  const day = document.querySelector<HTMLElement>(dayButton('2026-11-19'))!;
  await waitFor(() => expect(document.activeElement).toBe(day));
  const calls = recordFocus();
  const next = [...document.querySelectorAll('button')].find((each) =>
    /next/i.test(each.getAttribute('aria-label') ?? ''),
  )!;
  // A press that leaves the focus on the day, as WebKit on macOS does.
  next.addEventListener('mousedown', (event) => event.preventDefault());
  await userEvent.click(next);
  await waitFor(() => expect(calls).not.toEqual([]));
  await settle();
  expect(calls.filter((call) => call.ring)).toEqual([]);
});

test.each([
  { name: 'a day outside the month', root: outsideDays, from: dayButton('2026-12-01') },
  {
    name: 'a month',
    root: { ...calendar, defaultView: 'month' },
    from: '[data-month="2026-10"]',
  },
])(
  'Calendar: a press on $name gives the day that takes the focus no ring',
  async ({ root, from }) => {
    mount(CalendarParts, { root, views: true });
    await nextTick();
    const start = document.querySelector<HTMLElement>(from)!;
    // WebKit on macOS gives a pressed button no focus.
    start.focus();
    await settle();
    const calls = recordFocus();
    await userEvent.click(start);
    await waitFor(() => expect(calls).not.toEqual([]));
    await settle();
    expect(calls.filter((call) => call.ring)).toEqual([]);
  },
);

describe('Toast.Close gives the focus back', () => {
  const before = () => document.querySelector<HTMLElement>('#toast-before')!;
  const close = () => document.querySelector<HTMLElement>('[data-id=a] button:last-of-type')!;

  /** Adds a toast, and moves the focus into it as `entry` says. */
  async function enterToast(entry: string) {
    const { exposed } = mount(ToastParts);
    await nextTick();
    const manager = exposed.manager as UseToastManagerReturnValue;
    await userEvent.click(before());
    manager.add({ id: 'a', title: 'a', timeout: 0, initialFocus: entry === '`initialFocus`' });
    await waitFor(() => expect(close()).not.toBe(null));
    if (entry === 'F6') await userEvent.keyboard('{F6}');
    if (entry !== '`initialFocus`') close().focus();
    await waitFor(() => expect(document.activeElement).toBe(close()));
    return recordFocus();
  }

  const entries = [{ entry: '`initialFocus`' }, { entry: 'F6' }, { entry: 'a script' }];

  test.each(entries)('with the ring after Enter, when $entry moved it', async ({ entry }) => {
    const calls = await enterToast(entry);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(document.activeElement).toBe(before()));
    expect(calls).toEqual([{ element: before(), ring: true }]);
  });

  test.each(entries)('with no option after a press, when $entry moved it', async ({ entry }) => {
    const calls = await enterToast(entry);
    await userEvent.click(close());
    await waitFor(() => expect(document.activeElement).toBe(before()));
    expect(calls).toEqual([{ element: before(), ring: undefined }]);
  });
});

describe('Toast.Viewport', () => {
  const byId = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
  const viewport = () => document.querySelector<HTMLElement>('[data-testid=viewport]')!;
  const toast = () => document.querySelector<HTMLElement>('[data-id=a]')!;
  const lastButton = () => toast().querySelector<HTMLElement>('button:last-of-type')!;

  /** Presses the input before the toasts, and moves the focus into the viewport with F6. */
  async function enterViewport(list?: Record<string, unknown>) {
    const { exposed } = mount(ToastParts, { list });
    await nextTick();
    const manager = exposed.manager as UseToastManagerReturnValue;
    manager.add({ id: 'a', title: 'a', timeout: 0 });
    await waitFor(() => expect(toast()).not.toBe(null));
    await userEvent.click(byId('toast-before'));
    await userEvent.keyboard('{F6}');
    await waitFor(() => expect(document.activeElement).toBe(viewport()));
    await settle();
    return { manager, calls: recordFocus() };
  }

  test.each(['{F6}', '{Escape}', '{Shift>}{Tab}{/Shift}'])(
    '%s gives the focus back with the ring',
    async (key) => {
      const { calls } = await enterViewport();
      await userEvent.keyboard(key);
      expect(document.activeElement).toBe(byId('toast-before'));
      expect(calls).toEqual([{ element: byId('toast-before'), ring: true }]);
    },
  );

  // The sentinel after the toasts gets the focus from outside at a Shift+Tab, and from a toast at a
  // Tab. The focus of a script stands for the key, because WebKit on macOS gives Tab no button.
  test('a sentinel gives the focus to a toast with the ring, and gives it back with the ring', async () => {
    const { calls } = await enterViewport();
    const [first, last] = viewport().querySelectorAll<HTMLElement>(':scope > span[aria-hidden]');
    byId('toast-after').focus();
    last!.focus();
    expect(calls.at(-1)).toEqual({ element: lastButton(), ring: true });
    first!.focus();
    expect(calls.at(-1)).toEqual({ element: byId('toast-before'), ring: true });
  });

  test('a focus with the ring goes to the root with the ring when its button leaves', async () => {
    const list = reactive({ close: { hidden: false } });
    const { calls } = await enterViewport(list);
    lastButton().focus({ focusVisible: true });
    await settle();
    expect(document.activeElement).toBe(lastButton());
    calls.length = 0;
    list.close.hidden = true;
    await waitFor(() => expect(document.activeElement).toBe(toast()));
    expect(calls).toEqual([{ element: toast(), ring: true }]);
  });
});

// Only WebKit selects the next radio with a click at an arrow key with Ctrl.
test.runIf(server.browser === 'webkit')(
  'RadioGroup: the focus that goes back after an arrow key with Ctrl has the ring',
  async () => {
    mount(RadioChoices, { items, group: { name: 'storage', defaultValue: 'a' } });
    await nextTick();
    const radio = document.querySelector<HTMLElement>('#a')!;
    await userEvent.click(radio);
    radio.focus();
    const calls = recordFocus();
    await userEvent.keyboard('{Control>}{ArrowDown}{/Control}');
    await waitFor(() => expect(calls).toEqual([{ element: radio, ring: true }]));
  },
);
