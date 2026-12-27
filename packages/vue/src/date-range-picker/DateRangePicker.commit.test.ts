import { afterEach, describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { DateRangePickerRootCommitEventDetails } from '@vase-ui/vue/date-range-picker';
import DateRangePickerParts from '../../test/fixtures/DateRangePickerParts.vue';
import { startFastPress } from '../../test/pointer';
import { mount, settle } from '../../test/render';
import { waitFor } from '../../test/waitFor';

type Props = Record<string, unknown>;

const range = (start: string | null, end: string | null) => [
  start && Temporal.PlainDate.from(start),
  end && Temporal.PlainDate.from(end),
];
const text = (value: readonly unknown[]) => value.map(String).join(' ');

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const dayButton = (date: string) =>
  document.querySelector<HTMLButtonElement>(`[data-date="${date}"] button`)!;
const centerOf = (date: string) => {
  const rect = dayButton(date).getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};
const segment = (end: string, unit: string) =>
  document.querySelector<HTMLInputElement>(`[data-testid="${end}"] [data-type="${unit}"]`)!;

afterEach(async () => {
  await userEvent.pointer({ coords: { x: 0, y: 0 }, keys: '[/MouseLeft]' });
});

/** A picker with `v-model` that writes each commit in `log`. */
async function mountPicker(log: string[], modelValue: unknown[], props: Props = {}) {
  const root = reactive<Props>({
    locale: 'en-US',
    modelValue,
    'onUpdate:modelValue': (value: unknown) => (root.modelValue = value),
    onValueCommitted: (value: readonly unknown[], details: DateRangePickerRootCommitEventDetails) =>
      log.push(`${text(value)} ${details.reason} ${details.event.type}`),
    ...props,
  });
  mount(DateRangePickerParts, { root });
  await nextTick();
  return root;
}

async function type(end: string, unit: string, keys: string) {
  segment(end, unit).focus();
  await userEvent.keyboard(keys);
}

async function leave() {
  document.querySelector<HTMLElement>('#outside')!.focus();
  await settle();
}

async function opened(date: string) {
  await waitFor(() => expect(dayButton(date)).toHaveFocus());
}

describe('the fields', () => {
  test('a range typed in both fields gives one commit when the focus leaves both', async () => {
    const log: string[] = [];
    await mountPicker(log, range(null, null));
    await type('start', 'month', '11142026');
    await type('end', 'month', '11202026');
    expect(log).toEqual([]);
    await leave();
    expect(log).toEqual(['2026-11-14 2026-11-20 input-blur focusout']);
  });

  test('an empty field is `null` in the range of the commit', async () => {
    const log: string[] = [];
    await mountPicker(log, range('2026-11-14', '2026-11-20'));
    for (const unit of ['month', 'day', 'year']) await type('end', unit, '{Backspace}');
    await leave();
    expect(log).toEqual(['2026-11-14 null input-blur focusout']);
  });

  test.each([
    { end: 'start', date: '2026-11-15 2026-11-20', other: 'end' },
    { end: 'end', date: '2026-11-14 2026-11-15', other: 'start' },
  ])(
    'a partial entry in the $end field holds the commit of the range',
    async ({ end, date, other }) => {
      const log: string[] = [];
      await mountPicker(log, range('2026-11-14', '2026-11-20'));
      const first = segment(end, 'day').value;
      await type(end, 'day', '{Backspace}{Enter}');
      // The browser gives the focus to the invalid field at Enter.
      await type(other, 'day', '{ArrowUp}{Enter}');
      await type(other, 'day', '{ArrowDown}');
      await leave();
      await type(end, 'day', first);
      await leave();
      expect(log).toEqual([]);
      await type(end, 'day', '{Backspace}');
      await leave();
      await type(end, 'day', '15');
      await leave();
      expect(log).toEqual([`${date} input-blur focusout`]);
    },
  );
});

describe('the calendar', () => {
  test('the press on the second end commits', async () => {
    const log: string[] = [];
    await mountPicker(log, range('2026-11-02', '2026-11-04'), { defaultOpen: true });
    await opened('2026-11-02');
    await userEvent.click(dayButton('2026-11-10'));
    await settle();
    expect(log).toEqual([]);
    await userEvent.click(dayButton('2026-11-12'));
    await waitFor(() => expect(popup()).toBe(null));
    await leave();
    expect(log).toEqual(['2026-11-10 2026-11-12 day-press click']);
  });

  test('a drag commits at its release', async () => {
    const log: string[] = [];
    await mountPicker(log, range('2026-11-02', '2026-11-04'), { defaultOpen: true });
    await opened('2026-11-02');
    await userEvent.pointer([
      { coords: centerOf('2026-11-10'), keys: '[MouseLeft>]' },
      { coords: centerOf('2026-11-11') },
      { coords: centerOf('2026-11-12') },
    ]);
    expect(log).toEqual([]);
    await userEvent.pointer({ keys: '[/MouseLeft]' });
    await waitFor(() => expect(log).toEqual(['2026-11-10 2026-11-12 drag pointerup']));
  });

  test('a range with one end commits when the focus leaves the picker, and not when Escape puts back the range', async () => {
    const log: string[] = [];
    await mountPicker(log, range('2026-11-02', '2026-11-04'), { defaultOpen: true });
    await opened('2026-11-02');
    await userEvent.click(dayButton('2026-11-10'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup()).toBe(null));
    await leave();
    expect(log).toEqual([]);
    await userEvent.click(document.querySelector('[data-testid="trigger"]')!);
    await opened('2026-11-02');
    await userEvent.click(dayButton('2026-11-10'));
    await leave();
    expect(log).toEqual(['2026-11-10 null input-blur focusout']);
  });

  test('a range with one end commits when the focus leaves the picker in the task of the press', async () => {
    const log: string[] = [];
    await mountPicker(log, range('2026-11-02', '2026-11-04'), { defaultOpen: true });
    await opened('2026-11-02');
    startFastPress(dayButton('2026-11-10')).release();
    await leave();
    expect(log).toEqual(['2026-11-10 null input-blur focusout']);
  });
});
