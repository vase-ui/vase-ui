import { afterEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { RangeCalendarRootChangeEventDetails } from '@vase-ui/vue/range-calendar';
import CalendarParts from '../../test/fixtures/CalendarParts.vue';
import { mount } from '../../test/render';

const day = (value: string) => Temporal.PlainDate.from(value);
const today = day('2026-11-18');

afterEach(async () => {
  await userEvent.pointer({ coords: { x: 0, y: 0 }, keys: '[/MouseLeft]' });
});

async function mountRange(root: Record<string, unknown> = {}) {
  const log: string[] = [];
  const props = reactive<Record<string, unknown>>({
    today,
    locale: 'en-US',
    onValueChange: (value: unknown[], details: RangeCalendarRootChangeEventDetails) =>
      log.push(`valueChange ${value.map(String).join(' ')} ${details.reason}`),
    ...root,
  });
  const { root: container } = mount(CalendarParts, { range: true, root: props });
  await nextTick();
  const button = (date: string) =>
    container.querySelector<HTMLElement>(`[data-date="${date}"] button`)!;
  const at = (date: string) => {
    const rect = button(date).getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };
  const find = (name: string) =>
    [...container.querySelectorAll(`td[${name}]`)].map((element) =>
      element.getAttribute('data-date'),
    );
  return {
    log,
    props,
    container,
    button,
    at,
    shown: () => ({ start: find('data-range-start'), end: find('data-range-end') }),
  };
}

/** Sends a pointer event of a script to the button of a day, at the center of the day `to`. */
function fire(
  { button, at }: Awaited<ReturnType<typeof mountRange>>,
  type: string,
  date: string,
  init: PointerEventInit,
  to = date,
) {
  const { x: clientX, y: clientY } = at(to);
  button(date).dispatchEvent(
    new PointerEvent(type, { bubbles: true, buttons: 1, clientX, clientY, ...init }),
  );
}

describe('a drag with the real pointer', () => {
  test('makes a range in one change, and its click is no press', async () => {
    const { at, log, shown } = await mountRange();
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-11') },
      { coords: at('2026-11-12') },
    ]);
    expect(shown()).toEqual({ start: ['2026-11-10'], end: ['2026-11-12'] });
    expect(log).toEqual([]);
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    await nextTick();
    expect(log).toEqual(['valueChange 2026-11-10 2026-11-12 drag']);
  });

  test('Escape ends the drag, and the click of the release is no press', async () => {
    const { at, log, shown } = await mountRange();
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-12') },
    ]);
    await userEvent.keyboard('{Escape}');
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    await nextTick();
    expect(log).toEqual([]);
    expect(shown()).toEqual({ start: [], end: [] });
  });

  test('ends at a move with no button down, as Firefox gives for a release outside the page', async () => {
    const range = await mountRange();
    const mouse = { pointerId: 9, pointerType: 'mouse' };
    fire(range, 'pointerdown', '2026-11-10', mouse);
    fire(range, 'pointermove', '2026-11-10', mouse, '2026-11-12');
    fire(range, 'pointermove', '2026-11-10', { ...mouse, buttons: 0 }, '2026-11-14');
    await nextTick();
    expect(range.log).toEqual(['valueChange 2026-11-10 2026-11-12 drag']);
  });

  test('a second finger changes nothing in the drag of the first one', async () => {
    const range = await mountRange();
    const first = { pointerId: 7, pointerType: 'touch' };
    const second = { pointerId: 8, pointerType: 'touch' };
    fire(range, 'pointerdown', '2026-11-10', first);
    fire(range, 'pointermove', '2026-11-10', first, '2026-11-12');
    fire(range, 'pointerdown', '2026-11-18', second);
    fire(range, 'pointermove', '2026-11-18', second, '2026-11-20');
    await nextTick();
    expect(range.shown()).toEqual({ start: ['2026-11-10'], end: ['2026-11-12'] });
    fire(range, 'pointerup', '2026-11-18', { ...second, buttons: 0 }, '2026-11-20');
    expect(range.log).toEqual([]);
    fire(range, 'pointerup', '2026-11-10', { ...first, buttons: 0 }, '2026-11-12');
    expect(range.log).toEqual(['valueChange 2026-11-10 2026-11-12 drag']);
  });

  test('ends with no change when another element takes the pointer, and the next drag makes a range', async () => {
    const { at, log, container, shown } = await mountRange();
    let pointerId = 0;
    container.addEventListener('pointerdown', (event) => (pointerId = event.pointerId));
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-12') },
    ]);
    container.setPointerCapture(pointerId);
    await userEvent.pointer({ coords: at('2026-11-13') });
    await nextTick();
    expect(shown()).toEqual({ start: [], end: [] });
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    expect(log).toEqual([]);
    await userEvent.pointer([
      { coords: at('2026-11-17'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-19') },
      { keys: '[/MouseLeft]' },
    ]);
    expect(log).toEqual(['valueChange 2026-11-17 2026-11-19 drag']);
  });

  test('does nothing in a read-only range', async () => {
    const { at, log, shown } = await mountRange({ readonly: true });
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-12') },
    ]);
    expect(shown()).toEqual({ start: [], end: [] });
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    await nextTick();
    expect(log).toEqual([]);
  });

  test('stops at the last day that maxDays allows', async () => {
    const { at, log } = await mountRange({ maxDays: 2 });
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-13') },
      { keys: '[/MouseLeft]' },
    ]);
    expect(log).toEqual(['valueChange 2026-11-10 2026-11-11 drag']);
  });

  test('ends when the button of its first day leaves the document', async () => {
    const { at, log, props, container, shown } = await mountRange();
    await userEvent.pointer([
      { coords: at('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: at('2026-11-12') },
    ]);
    props.hiddenDates = day('2026-11-10');
    await nextTick();
    const below = container.getBoundingClientRect().bottom + 40;
    await userEvent.pointer([{ coords: { x: 2, y: below } }, { keys: '[/MouseLeft]' }]);
    await userEvent.hover(container.querySelector('[data-date="2026-11-14"] button')!);
    await nextTick();
    expect(log).toEqual([]);
    expect(shown()).toEqual({ start: [], end: [] });
  });
});
