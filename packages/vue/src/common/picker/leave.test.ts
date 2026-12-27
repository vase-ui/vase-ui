import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import DatePickerParts from '../../../test/fixtures/DatePickerParts.vue';
import DateRangePickerParts from '../../../test/fixtures/DateRangePickerParts.vue';
import PickerFieldInPopup from '../../../test/fixtures/PickerFieldInPopup.vue';
import PickerInDialog from '../../../test/fixtures/PickerInDialog.vue';
import PickerInPicker from '../../../test/fixtures/PickerInPicker.vue';
import TimePickerParts from '../../../test/fixtures/TimePickerParts.vue';
import { mount, settle } from '../../../test/render';
import { waitFor } from '../../../test/waitFor';

type Props = Record<string, unknown>;

const day = (text: string) => Temporal.PlainDate.from(text);
const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const trigger = () => byTestId('trigger')!;
const segments = () => document.querySelectorAll<HTMLElement>('[role="spinbutton"]');

/** Props of a `Field.Root` that writes each leave in `log`. It never keeps `touched`. */
const loggedField = (log: string[], name = ''): Props => ({
  validationMode: 'blur',
  touched: false,
  'onUpdate:touched': () => log.push(`${name}touched`),
  validate: () => {
    log.push(`${name}validate`);
    return 'Wrong';
  },
});

const loggedRoot = (log: string[], defaultValue: unknown): Props => ({
  locale: 'en-US',
  defaultValue,
  onValueCommitted: () => log.push('commit'),
});

async function mountPicker(component: Parameters<typeof mount>[0], props: Props) {
  mount(component, props);
  await nextTick();
}

async function leave() {
  document.querySelector<HTMLElement>('#outside')!.focus();
  await settle();
  await settle();
}

/** The input takes the focus at the press, also in WebKit on macOS. */
const pressOutside = () => userEvent.click(document.querySelector('#before')!);

async function focusIn(id: string) {
  await waitFor(() => expect(byTestId(id)).toContainElement(document.activeElement as HTMLElement));
  await settle();
}

async function closed(id = 'popup') {
  await waitFor(() => expect(byTestId(id)).toBe(null));
  await settle();
}

const openFromField = () => userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

describe.each([
  {
    family: 'DatePicker',
    parts: DatePickerParts,
    value: day('2026-11-14'),
    pick: '{ArrowRight}{Enter}',
    noField: { noField: true },
  },
  {
    family: 'DateRangePicker',
    parts: DateRangePickerParts,
    value: [day('2026-11-14'), day('2026-11-20')],
    pick: '{ArrowRight}{Enter}{ArrowRight}{Enter}',
    noField: { noFields: true },
  },
  {
    family: 'TimePicker',
    parts: TimePickerParts,
    value: Temporal.PlainTime.from('09:30'),
    pick: '{ArrowDown}{Enter}',
    noField: { noField: true },
  },
])('$family in a Field', ({ parts, value, pick, noField }) => {
  test('a leave of the field commits, and then the Field counts it and validates', async () => {
    const log: string[] = [];
    await mountPicker(parts, { root: loggedRoot(log, value), fieldRoot: loggedField(log) });
    segments()[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    trigger().focus();
    await settle();
    expect(log).toEqual([]);
    await leave();
    expect(log).toEqual(['commit', 'touched', 'validate']);
  });

  test('an open from the field and a pick are no leave', async () => {
    const log: string[] = [];
    await mountPicker(parts, { root: loggedRoot(log, value), fieldRoot: loggedField(log) });
    segments()[0]!.focus();
    await openFromField();
    await focusIn('popup');
    expect(log).toEqual([]);
    await userEvent.keyboard(pick);
    await closed();
    expect(log).toEqual(['commit']);
    await leave();
    expect(log).toEqual(['commit', 'touched', 'validate']);
  });

  test.each([
    { name: 'with a field', props: {} },
    { name: 'with only a trigger', props: noField },
  ])('$name, a leave of the trigger after Escape counts', async ({ props }) => {
    const log: string[] = [];
    await mountPicker(parts, {
      root: loggedRoot(log, value),
      fieldRoot: loggedField(log),
      ...props,
    });
    await userEvent.click(trigger());
    await focusIn('popup');
    await userEvent.keyboard('{Escape}');
    await closed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(log).toEqual([]);
    await leave();
    expect(log).toEqual(['touched', 'validate']);
  });

  test('a press outside that closes the popup counts one time', async () => {
    const log: string[] = [];
    await mountPicker(parts, { root: loggedRoot(log, value), fieldRoot: loggedField(log) });
    await userEvent.click(trigger());
    await focusIn('popup');
    await pressOutside();
    await closed();
    await settle();
    expect(log).toEqual(['touched', 'validate']);
  });

  test('Tab out of the popup commits one time, in the event that moves the focus', async () => {
    const log: string[] = [];
    let current: Event | undefined;
    let given: Event | undefined;
    const root = {
      ...loggedRoot(log, value),
      onValueCommitted: (_: unknown, details: { event: Event }) => {
        log.push('commit');
        // eslint-disable-next-line @typescript-eslint/no-deprecated -- only `window.event` gives the event that runs the listener
        current = window.event;
        given = details.event;
      },
    };
    await mountPicker(parts, { root, fieldRoot: loggedField(log) });
    segments()[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await openFromField();
    await focusIn('popup');
    expect(log).toEqual([]);
    await userEvent.keyboard('{Tab}');
    await closed();
    await waitFor(() => expect(log).toEqual(['commit', 'touched', 'validate']));
    await settle();
    expect(log).toEqual(['commit', 'touched', 'validate']);
    expect(given!.type).toBe('focusout');
    expect(current).toBe(given);
  });
});

// The focus stays on the last sentinel, and the close removes it. Only Chromium then sends
// `focusout` (test/measurements/popup.test.ts).
test.each([
  { name: 'a popup that unmounts', portal: {} },
  { name: 'a popup that stays mounted', portal: { keepMounted: true } },
])('Tab out of $name with no tab stop after it is a leave', async ({ portal }) => {
  const log: string[] = [];
  await mountPicker(DatePickerParts, {
    root: loggedRoot(log, day('2026-11-14')),
    fieldRoot: loggedField(log),
    portal,
  });
  for (const button of document.querySelectorAll<HTMLElement>('[type="submit"], [type="reset"]')) {
    button.tabIndex = -1;
  }
  document.querySelector<HTMLElement>('#outside')!.tabIndex = -1;
  segments()[0]!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await openFromField();
  await focusIn('popup');
  await userEvent.keyboard('{Tab}');
  await waitFor(() => expect(document.body).toHaveFocus());
  await waitFor(() => expect(log).toEqual(['commit', 'touched', 'validate']));
  await settle();
  expect(log).toEqual(['commit', 'touched', 'validate']);
});

test('Tab in a popup that keeps the focus is no leave', async () => {
  const log: string[] = [];
  await mountPicker(DatePickerParts, {
    root: { ...loggedRoot(log, day('2026-11-14')), modal: 'trap-focus' },
    fieldRoot: loggedField(log),
    close: true,
  });
  segments()[0]!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await openFromField();
  await focusIn('popup');
  byTestId('close')!.focus();
  await userEvent.keyboard('{Tab}');
  await focusIn('popup');
  expect(byTestId('close')).not.toHaveFocus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await waitFor(() => expect(byTestId('close')).toHaveFocus());
  await settle();
  expect(log).toEqual([]);
});

test.each([
  { name: 'the trigger', props: {}, target: trigger },
  { name: 'the field with no trigger', props: { noTrigger: true }, target: () => segments()[0]! },
])('Shift+Tab out of the popup to $name is no leave', async ({ props, target }) => {
  const log: string[] = [];
  await mountPicker(DatePickerParts, {
    root: loggedRoot(log, day('2026-11-14')),
    fieldRoot: loggedField(log),
    popup: { initialFocus: () => byTestId('popup') },
    ...props,
  });
  segments()[0]!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await openFromField();
  await focusIn('popup');
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await waitFor(() => expect(target()).toHaveFocus());
  await settle();
  expect(log).toEqual([]);
  await leave();
  expect(log).toEqual(['commit', 'touched', 'validate']);
});

test('a move between the two fields of a range is no leave', async () => {
  const log: string[] = [];
  await mountPicker(DateRangePickerParts, {
    root: loggedRoot(log, [null, null]),
    fieldRoot: loggedField(log),
  });
  const first = (id: string) => byTestId(id)!.querySelector<HTMLElement>('[role="spinbutton"]')!;
  first('start').focus();
  first('end').focus();
  first('start').focus();
  await settle();
  expect(log).toEqual([]);
  await leave();
  expect(log).toEqual(['touched', 'validate']);
});

test('a time field beside the field of a picker counts as a part', async () => {
  const log: string[] = [];
  await mountPicker(DatePickerParts, {
    root: loggedRoot(log, Temporal.PlainDateTime.from('2026-11-14T09:30')),
    fieldRoot: loggedField(log),
    inlineTimeField: { 'aria-label': 'Time' },
  });
  segments()[0]!.focus();
  document.querySelector<HTMLElement>('[aria-label="Time"] input')!.focus();
  await settle();
  expect(log).toEqual([]);
  await leave();
  expect(log).toEqual(['touched', 'validate']);
});

// Chromium sends `focusout` for a focused element that Vue removes.
test('a segment that leaves the document with the focus is no leave', async () => {
  const log: string[] = [];
  const root = reactive({
    ...loggedRoot(log, Temporal.PlainDateTime.from('2026-11-14T09:30')),
    granularity: 'minute',
  });
  await mountPicker(DatePickerParts, { root, fieldRoot: loggedField(log) });
  segments()[4]!.focus();
  root.granularity = 'day';
  await settle();
  expect(document.body).toHaveFocus();
  expect(log).toEqual([]);
});

test.each([
  { name: 'Tab out of the popup', act: () => userEvent.keyboard('{Tab}{Tab}{Tab}') },
  { name: 'a press outside', act: pressOutside },
])('a picker whose field is in its popup: $name is a leave', async ({ act }) => {
  const log: string[] = [];
  await mountPicker(PickerFieldInPopup, {
    root: loggedRoot(log, day('2026-11-14')),
    fieldRoot: loggedField(log),
  });
  await userEvent.click(trigger());
  await focusIn('popup');
  await act();
  await closed();
  await waitFor(() => expect(log).toContain('touched'));
  await settle();
  // A close before the validation removes the control of the `Field`.
  expect(log.filter((line) => line !== 'validate')).toEqual(['touched']);
});

describe('a picker in the popup of another picker', () => {
  async function mountNested(props: Props) {
    await mountPicker(PickerInPicker, {
      day: day('2026-11-18'),
      time: Temporal.PlainTime.from('15:00'),
      ...props,
    });
    await userEvent.click(byTestId('date-trigger')!);
    await focusIn('date-popup');
    await userEvent.click(byTestId('time-trigger')!);
    await focusIn('time-popup');
  }

  test('each picker tells only its own Field', async () => {
    const log: string[] = [];
    await mountNested({
      dateField: loggedField(log, 'date '),
      timeField: loggedField(log, 'time '),
    });
    await userEvent.keyboard('{Escape}');
    await closed('time-popup');
    byTestId('date-popup')!.focus();
    await settle();
    await settle();
    expect(log).toEqual(['time touched', 'time validate']);
    await userEvent.keyboard('{Escape}');
    await closed('date-popup');
    await leave();
    expect(log.slice(2)).toEqual(['date touched', 'date validate']);
  });

  test('a press outside that closes both popups is a leave of both', async () => {
    const log: string[] = [];
    await mountNested({
      dateField: loggedField(log, 'date '),
      timeField: loggedField(log, 'time '),
    });
    await pressOutside();
    await closed('date-popup');
    await waitFor(() => expect(log).toContain('date touched'));
    await settle();
    // The close can remove the time picker before its validation.
    expect(log.filter((line) => line.endsWith('touched')).sort()).toEqual([
      'date touched',
      'time touched',
    ]);
  });

  test('an inner picker with no Field of its own tells none', async () => {
    const log: string[] = [];
    await mountNested({ dateField: loggedField(log), noTimeField: true });
    await userEvent.keyboard('{Escape}');
    await closed('time-popup');
    byTestId('date-popup')!.focus();
    await settle();
    await settle();
    expect(log).toEqual([]);
  });
});

test('a picker in a Dialog tells only its own Field, one time also with the trigger in the field', async () => {
  const log: string[] = [];
  await mountPicker(PickerInDialog, {
    root: loggedRoot(log, day('2026-11-14')),
    outerField: loggedField(log, 'outer '),
    fieldRoot: loggedField(log),
  });
  await userEvent.click(trigger());
  await focusIn('popup');
  await userEvent.keyboard('{Escape}');
  await closed();
  await waitFor(() => expect(trigger()).toHaveFocus());
  expect(log).toEqual([]);
  await leave();
  expect(log).toEqual(['touched', 'validate']);
});
