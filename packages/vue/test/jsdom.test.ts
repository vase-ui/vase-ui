import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, type Component } from 'vue';
import { relativeZoom } from '../src/popup/placement';
import AutocompleteParts from './fixtures/AutocompleteParts.vue';
import CalendarParts from './fixtures/CalendarParts.vue';
import ComboboxParts from './fixtures/ComboboxParts.vue';
import ContextMenuParts from './fixtures/ContextMenuParts.vue';
import DatePickerParts from './fixtures/DatePickerParts.vue';
import DialogParts from './fixtures/DialogParts.vue';
import DrawerParts from './fixtures/DrawerParts.vue';
import MenuFilterParts from './fixtures/MenuFilterParts.vue';
import MenuParts from './fixtures/MenuParts.vue';
import NavigationMenuParts from './fixtures/NavigationMenuParts.vue';
import OTPFields from './fixtures/OTPFields.vue';
import PopoverParts from './fixtures/PopoverParts.vue';
import PopoverViewportParts from './fixtures/PopoverViewportParts.vue';
import PreviewCardParts from './fixtures/PreviewCardParts.vue';
import ResizableLayout from './fixtures/ResizableLayout.vue';
import ScrollAreaParts from './fixtures/ScrollAreaParts.vue';
import SelectParts from './fixtures/SelectParts.vue';
import SliderParts from './fixtures/SliderParts.vue';
import TabsParts from './fixtures/TabsParts.vue';
import ToastParts from './fixtures/ToastParts.vue';
import TooltipParts from './fixtures/TooltipParts.vue';
import { centerOf, moveTo, panelsAndHandles, press, release } from './resizable';
import { mount } from './render';
import { waitFor } from './waitFor';

// A user of the library can run tests in jsdom or in happy-dom. These cases run in a browser and take
// away the functions that one of the two does not have.

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Replaces a property of `object` or of its prototype, or removes it, until the test ends. */
function replace(object: object, name: string, property?: PropertyDescriptor) {
  let holder = object;
  while (!Object.hasOwn(holder, name)) holder = Object.getPrototypeOf(holder) as object;
  const original = Object.getOwnPropertyDescriptor(holder, name)!;
  Reflect.deleteProperty(holder, name);
  if (property) Object.defineProperty(holder, name, { ...property, configurable: true });
  onTestFinished(() => {
    Object.defineProperty(holder, name, original);
  });
}

const byKey = (key: string) => document.querySelector<HTMLElement>(`[data-key="${key}"]`)!;
const click = (element: () => HTMLElement) => () => userEvent.click(element());
const hover = (element: () => HTMLElement) => () => userEvent.hover(element());
const trigger = () => byTestId('trigger')!;

const popups: {
  name: string;
  parts: Component;
  props?: Record<string, unknown>;
  open: () => Promise<unknown>;
  popup?: string;
}[] = [
  { name: 'a drawer', parts: DrawerParts, open: click(trigger) },
  { name: 'a popover', parts: PopoverParts, open: click(() => byKey('t')) },
  {
    name: 'a popover with a viewport',
    parts: PopoverViewportParts,
    open: click(() => document.getElementById('one')!),
  },
  {
    name: 'a menu',
    parts: MenuParts,
    props: { items: [{ key: 'a' }, { key: 'b' }] },
    open: click(trigger),
  },
  { name: 'a menu with a filter', parts: MenuFilterParts, open: click(trigger) },
  {
    name: 'a context menu',
    parts: ContextMenuParts,
    open: () => userEvent.click(trigger(), { button: 'right' }),
  },
  { name: 'a select', parts: SelectParts, open: click(trigger) },
  { name: 'a combobox', parts: ComboboxParts, open: click(() => byTestId('input')!) },
  {
    name: 'an autocomplete',
    parts: AutocompleteParts,
    open: () => userEvent.type(byTestId('input')!, 'f'),
  },
  { name: 'a date picker', parts: DatePickerParts, open: click(trigger) },
  {
    name: 'a navigation menu',
    parts: NavigationMenuParts,
    open: click(() => byTestId('trigger-one')!),
  },
  {
    name: 'a preview card',
    parts: PreviewCardParts,
    props: { triggers: [{ key: 't', attrs: { delay: 0 } }] },
    open: hover(() => byKey('t')),
  },
  {
    name: 'a tooltip',
    parts: TooltipParts,
    props: { provider: { delay: 0 } },
    open: hover(() => byKey('t')),
    popup: 'popup-t',
  },
];

describe('with no layout functions', () => {
  beforeEach(() => {
    for (const name of ['getAnimations', 'checkVisibility', 'scrollIntoView', 'innerText']) {
      replace(document.body, name);
    }
    for (const name of ['elementFromPoint', 'elementsFromPoint']) replace(document, name);
    replace(window, 'ResizeObserver');
  });

  test.each(popups)('$name opens and closes', async ({ parts, props, open, popup = 'popup' }) => {
    mount(parts, props);
    await nextTick();
    await open();
    await waitFor(() => expect(byTestId(popup)).not.toBe(null));
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(byTestId(popup)?.getClientRects() ?? []).toHaveLength(0));
  });

  test('a dialog takes the focus and closes', async () => {
    mount(DialogParts);
    await nextTick();
    await userEvent.click(byKey('t'));
    await waitFor(() => expect(byTestId('field')).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(byTestId('popup')).toBe(null));
  });

  test('a popover with a viewport moves to another trigger', async () => {
    mount(PopoverViewportParts);
    await nextTick();
    await userEvent.click(document.getElementById('one')!);
    await waitFor(() => expect(byTestId('popup')).not.toBe(null));
    await userEvent.click(document.getElementById('two')!);
    await waitFor(() => {
      expect(
        [...document.querySelectorAll('[data-content]')].map(({ textContent }) =>
          textContent?.trim(),
        ),
      ).toEqual(['Two']);
    });
  });

  test.each([
    {
      name: 'preview card',
      parts: PreviewCardParts,
      props: { triggers: [{ key: 't', attrs: { delay: 0, closeDelay: 0 } }] },
      trigger: () => byKey('t'),
    },
    {
      name: 'navigation menu',
      parts: NavigationMenuParts,
      props: { root: { delay: 0, closeDelay: 0 } },
      trigger: () => byTestId('trigger-one')!,
    },
  ])(
    'a $name with `keepMounted` opens and closes again',
    async ({ parts, props, trigger: opener }) => {
      mount(parts, { portal: { keepMounted: true }, ...props });
      await nextTick();
      for (let count = 0; count < 2; count += 1) {
        await userEvent.hover(opener());
        await waitFor(() => expect(byTestId('popup')).not.toHaveAttribute('hidden'));
        await userEvent.hover(document.getElementById('outside')!);
        await waitFor(() => expect(byTestId('popup')).toHaveAttribute('hidden'));
      }
    },
  );

  test('a select closes at the end of a drag from its trigger to a place outside', async () => {
    mount(SelectParts);
    await nextTick();
    await press(trigger());
    await waitFor(() => expect(byTestId('popup')).not.toBe(null));
    await moveTo(centerOf(document.getElementById('outside')!));
    await release();
    await waitFor(() => expect(byTestId('popup')?.getClientRects() ?? []).toHaveLength(0));
  });

  test('the tabs move with the arrow keys', async () => {
    mount(TabsParts, { tabs: [{ key: 'a' }, { key: 'b' }], indicator: {} });
    await userEvent.click(byKey('a'));
    await userEvent.keyboard('{ArrowRight}');
    expect(byKey('b')).toHaveFocus();
  });

  test('a toast shows its label and closes', async () => {
    const { exposed } = mount(ToastParts);
    await nextTick();
    exposed.manager.add({ id: 'saved', title: 'Saved', timeout: 0 });
    await waitFor(() => expect(document.querySelector('[data-id="saved"]')).not.toBe(null));
    await userEvent.keyboard('{F6}{Tab}{Tab}');
    exposed.manager.add({ id: 'sent', title: 'Sent', timeout: 0 });
    await waitFor(() => expect(document.querySelector('[data-id="sent"]')).not.toBe(null));
    exposed.manager.close('saved');
    await waitFor(() => expect(document.querySelector('[data-id="saved"]')).toBe(null));
  });

  test('a scroll area measures itself after the mount', () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    mount(ScrollAreaParts);
    expect(() => vi.runAllTimers()).not.toThrow();
  });

  test('a slider with `thumbAlignment` edge moves with a key', async () => {
    const { root } = mount(SliderParts, { root: { defaultValue: 10, thumbAlignment: 'edge' } });
    const input = root.querySelector<HTMLInputElement>('input[type="range"]')!;
    input.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(input.value).toBe('11');
  });

  test('a resizable takes a press on its handle, and F6 goes to the next panel', async () => {
    const [first, handle, second] = panelsAndHandles('a', 'b');
    mount(ResizableLayout, {
      spec: { parts: [first, handle, { ...second, controls: ['control'] }] },
    });
    await nextTick();
    await press(byKey('h1'));
    await release();
    byKey('h1').focus();
    await userEvent.keyboard('{F6}');
    expect(document.getElementById('control')).toHaveFocus();
  });

  test('two presses make a range in a range calendar', async () => {
    const { root } = mount(CalendarParts, {
      range: true,
      root: { locale: 'en-US', today: Temporal.PlainDate.from('2026-11-01') },
    });
    await nextTick();
    for (const day of ['10', '12']) {
      await userEvent.click(root.querySelector(`[data-date="2026-11-${day}"] button`)!);
    }
    expect(root.querySelectorAll('td[aria-selected="true"]')).toHaveLength(3);
  });
});

// jsdom computes no `zoom`.
test('the zoom of an element is 1 in a DOM that computes no `zoom`', () => {
  replace(window, 'getComputedStyle', { value: () => ({}) });
  expect(relativeZoom(document.body, document.documentElement)).toBe(1);
});

// happy-dom has no `:focus-within`.
test('an OTP field moves the focus to the next slot in a DOM with no `:focus-within`', async () => {
  const { matches } = Element.prototype;
  replace(document.body, 'matches', {
    value(this: Element, selector: string) {
      return !selector.includes(':focus-within') && matches.call(this, selector);
    },
  });
  const { root } = mount(OTPFields);
  await nextTick();
  const slots = root.querySelectorAll<HTMLInputElement>('input:not([aria-hidden])');
  await userEvent.click(slots[0]!);
  await userEvent.keyboard('12');
  expect([...slots].map((slot) => slot.value).join('')).toBe('12');
  expect(slots[2]).toHaveFocus();
});

test('a drawer opens in a DOM that gives a mutation record for the same style, such as happy-dom', async () => {
  const { setProperty } = CSSStyleDeclaration.prototype;
  let writes = 0;
  replace(document.body.style, 'setProperty', {
    value(this: CSSStyleDeclaration, name: string, value: string) {
      writes += 1;
      // The write that starts itself again would stop the page.
      if (writes > 1000) throw new Error('A write of the style starts the next write.');
      this.removeProperty(name);
      setProperty.call(this, name, value);
    },
  });
  mount(DrawerParts);
  await nextTick();
  await userEvent.click(trigger());
  await waitFor(() => expect(byTestId('popup')).not.toBe(null));
  await nextTick();
  expect(writes).toBeLessThan(1000);
});

// jsdom gives an event the time of `Date.now()`.
test('a press after a hover open keeps the popover open in a DOM whose event times start at the epoch', async () => {
  replace(new Event('x'), 'timeStamp', { get: () => Date.now() });
  mount(PopoverParts, { triggers: [{ key: 't', attrs: { openOnHover: true, delay: 0 } }] });
  await nextTick();
  await userEvent.hover(byKey('t'));
  await waitFor(() => expect(byTestId('popup')).not.toBe(null));
  // A press command can come more than 500 ms after the open on a busy machine.
  byKey('t').click();
  await nextTick();
  expect(byKey('t')).toHaveAttribute('aria-expanded', 'true');
});
