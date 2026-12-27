import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { DatePickerRootCommitEventDetails } from '@vase-ui/vue/date-picker';
import DatePickerParts from '../../test/fixtures/DatePickerParts.vue';
import { mount, settle } from '../../test/render';
import { waitFor } from '../../test/waitFor';
import { closed } from '../../test/page';

type Props = Record<string, unknown>;

const day = (text: string) => Temporal.PlainDate.from(text);
const at = (text: string) => Temporal.PlainDateTime.from(text);

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const outside = () => document.querySelector<HTMLElement>('#outside')!;
const dayButton = (date: string) =>
  document.querySelector<HTMLButtonElement>(`[data-date="${date}"] button`)!;
const segment = (type: string) =>
  document.querySelector<HTMLInputElement>(`[role="group"] [data-type="${type}"]`)!;

/** A picker that writes each `update` and each commit in `log`. With `modelValue`, it has `v-model`. */
function logged(log: string[], props: Props) {
  const root = reactive<Props>({
    locale: 'en-US',
    'onUpdate:modelValue': (value: unknown) => {
      log.push(`update ${String(value)}`);
      if ('modelValue' in props) root.modelValue = value;
    },
    onValueCommitted: (value: unknown, details: DatePickerRootCommitEventDetails) =>
      log.push(`commit ${String(value)} ${details.reason} ${details.event.type}`),
    ...props,
  });
  return root;
}

async function mountPicker(setup: Props) {
  const { root, exposed } = mount(DatePickerParts, setup);
  await nextTick();
  return {
    exposed,
    trigger: root.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!,
    form: root.querySelector('form')!,
    formInput: root.querySelector<HTMLInputElement>('input[aria-hidden]')!,
  };
}

async function type(unit: string, keys: string) {
  segment(unit).focus();
  await userEvent.keyboard(keys);
}

async function leave() {
  outside().focus();
  await settle();
}

async function focusOn(date: string) {
  await waitFor(() => expect(dayButton(date)).toHaveFocus());
}

const commits = (log: string[]) => log.filter((line) => line.startsWith('commit'));

describe('the focus', () => {
  test('a move between the field, the calendar and the trigger commits nothing; a move out of them gives one commit', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    await type('day', '{ArrowUp}');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await focusOn('2026-11-15');
    await userEvent.keyboard('{Escape}');
    await closed(popup);
    await type('day', '{ArrowUp}');
    trigger.focus();
    await settle();
    expect(log).toEqual(['update 2026-11-15', 'update 2026-11-16']);
    await leave();
    expect(log.slice(2)).toEqual(['commit 2026-11-16 input-blur focusout']);
  });

  test('a press on the trigger commits nothing when it opens or closes the popup', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    await type('day', '{ArrowUp}');
    await userEvent.click(trigger);
    await focusOn('2026-11-15');
    await settle();
    // The popup can cover the trigger.
    trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, detail: 1 }));
    trigger.focus();
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await closed(popup);
    await settle();
    expect(commits(log)).toEqual([]);
    await leave();
    expect(commits(log)).toEqual(['commit 2026-11-15 input-blur focusout']);
  });

  // WebKit on macOS gives the focus to `<body>` at a press on a button
  // (test/measurements/select.test.ts).
  test('a press on the trigger that gives the focus to <body> commits only when the focus does not come back', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    const press = async (...types: string[]) => {
      for (const type of types)
        trigger.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, detail: 1 }));
      if (types[0] === 'mousedown') (document.activeElement as HTMLElement).blur();
      await settle();
    };
    await type('day', '{ArrowUp}');
    await press('mousedown');
    await press('mouseup', 'click');
    await focusOn('2026-11-15');
    await press('mousedown');
    await press('mouseup', 'click');
    await closed(popup);
    await waitFor(() => expect(trigger).toHaveFocus());
    await press('mousedown');
    expect(commits(log)).toEqual([]);
    await press('mouseup');
    await waitFor(() => expect(commits(log)).toEqual(['commit 2026-11-15 input-blur focusout']));
  });

  test('a press on the page that closes the popup and gives the focus to the trigger commits nothing', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    await type('day', '{ArrowUp}');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await focusOn('2026-11-15');
    document.body.style.minHeight = '100vh';
    await userEvent.click(document.body, { position: { x: 300, y: 2 } });
    document.body.style.minHeight = '';
    await closed(popup);
    await waitFor(() => expect(trigger).toHaveFocus());
    await settle();
    expect(commits(log)).toEqual([]);
    await leave();
    expect(commits(log)).toEqual(['commit 2026-11-15 input-blur focusout']);
  });

  test('Tab out of the popup commits', async () => {
    const log: string[] = [];
    await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    await type('day', '{ArrowUp}');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await focusOn('2026-11-15');
    await userEvent.keyboard('{Tab}');
    await closed(popup);
    await waitFor(() => expect(commits(log)).toEqual(['commit 2026-11-15 input-blur focusout']));
  });

  // The element keeps the focus in its document, and `focusout` has no related target
  // (test/measurements/tooltip.test.ts).
  test('a window that loses the focus ends the entry, also while the focus is in the popup', async () => {
    const log: string[] = [];
    await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    const leaveWindow = () =>
      document.activeElement!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await type('day', '{ArrowUp}');
    await settle();
    leaveWindow();
    expect(commits(log)).toEqual(['commit 2026-11-15 input-blur focusout']);
    await type('day', '{ArrowUp}');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await focusOn('2026-11-16');
    leaveWindow();
    expect(commits(log).slice(1)).toEqual(['commit 2026-11-16 input-blur focusout']);
    expect(popup()).not.toBe(null);
  });

  test('a move between the field and a time field beside it commits nothing', async () => {
    const log: string[] = [];
    await mountPicker({
      root: logged(log, { modelValue: at('2026-11-14T09:30') }),
      inlineTimeField: { 'aria-label': 'Time' },
    });
    const hour = document.querySelector<HTMLInputElement>('[aria-label="Time"] input')!;
    await type('day', '{ArrowUp}');
    hour.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(commits(log)).toEqual([]);
    await leave();
    expect(commits(log)).toEqual(['commit 2026-11-15T10:30:00 input-blur focusout']);
  });
});

describe('a pick, a key and Clear', () => {
  test('a pick commits after the update, also on the day that the field already shows', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({ root: logged(log, { modelValue: day('2026-11-14') }) });
    await userEvent.click(trigger);
    await focusOn('2026-11-14');
    await userEvent.click(dayButton('2026-11-20'));
    await closed(popup);
    await type('day', '{ArrowUp}');
    await userEvent.click(trigger);
    await focusOn('2026-11-21');
    await userEvent.click(dayButton('2026-11-21'));
    await closed(popup);
    await leave();
    expect(log).toEqual([
      'update 2026-11-20',
      'commit 2026-11-20 day-press click',
      'update 2026-11-21',
      'commit 2026-11-21 day-press click',
    ]);
  });

  test('a pick of a month commits', async () => {
    const log: string[] = [];
    await mountPicker({
      root: logged(log, {
        defaultValue: Temporal.PlainYearMonth.from('2026-11'),
        granularity: 'month',
        defaultOpen: true,
      }),
      months: true,
    });
    await waitFor(() => expect(popup()).not.toBe(null));
    const months = [...popup()!.querySelectorAll('button')];
    await userEvent.click(months.find((button) => button.textContent.startsWith('Mar'))!);
    await closed(popup);
    expect(log).toEqual(['update 2026-03', 'commit 2026-03 month-press click']);
  });

  test('Enter commits before the form submits', async () => {
    const log: string[] = [];
    const { form } = await mountPicker({
      root: logged(log, { defaultValue: at('2026-11-14T09:30') }),
      inlineTimeField: { 'aria-label': 'Time' },
    });
    form.addEventListener('submit', () => log.push('submit'));
    await type('day', '{ArrowUp}{Enter}');
    document.querySelector<HTMLInputElement>('[aria-label="Time"] input')!.focus();
    await userEvent.keyboard('{ArrowUp}{Enter}');
    await leave();
    expect(log.filter((line) => !line.startsWith('update'))).toEqual([
      'commit 2026-11-15T09:30:00 keyboard keydown',
      'submit',
      'commit 2026-11-15T10:30:00 keyboard keydown',
      'submit',
    ]);
  });

  test('Clear and a fill of the form input commit at once', async () => {
    const log: string[] = [];
    const { formInput } = await mountPicker({
      root: logged(log, { modelValue: day('2026-11-14') }),
      clear: true,
    });
    await userEvent.click(document.querySelector('[aria-label="Clear"]')!);
    formInput.value = '2027-03-14';
    formInput.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    await leave();
    expect(log).toEqual([
      'update null',
      'commit null clear-press click',
      'update 2027-03-14',
      'commit 2027-03-14 input-change input',
    ]);
  });
});

describe('no commit', () => {
  test('a value of the parent, a reset and `clear()`', async () => {
    const log: string[] = [];
    const root = logged(log, { modelValue: day('2026-11-14') });
    const { form, exposed } = await mountPicker({ root });
    await type('day', '{ArrowUp}');
    root.modelValue = day('2026-11-20');
    await settle();
    await leave();
    await type('day', '{Backspace}');
    form.reset();
    await settle();
    await leave();
    await type('day', '{Backspace}');
    exposed.field.clear();
    await leave();
    expect(commits(log)).toEqual([]);
  });

  test('a pick and an entry that a controlled parent refuses', async () => {
    const log: string[] = [];
    const { trigger } = await mountPicker({
      root: logged(log, { modelValue: day('2026-11-14'), 'onUpdate:modelValue': () => {} }),
    });
    await type('day', '{ArrowUp}{Enter}');
    await userEvent.click(trigger);
    await focusOn('2026-11-14');
    await userEvent.click(dayButton('2026-11-20'));
    await closed(popup);
    await leave();
    expect(log).toEqual([]);
  });
});

describe('a partial entry', () => {
  test('of the field commits nothing until the date is whole and another one', async () => {
    const log: string[] = [];
    await mountPicker({ root: logged(log, { modelValue: day('2026-12-26') }) });
    await type('day', '{Backspace}{Enter}');
    await leave();
    await type('day', '26');
    await leave();
    expect(commits(log)).toEqual([]);
    await type('day', '{Backspace}');
    await leave();
    await type('day', '27');
    await leave();
    expect(commits(log)).toEqual(['commit 2026-12-27 input-blur focusout']);
  });

  test('of the time field in the popup holds the commit, and a pick then commits a whole value', async () => {
    const log: string[] = [];
    await mountPicker({
      root: logged(log, {
        modelValue: at('2026-11-14T09:30'),
        defaultOpen: true,
        closeOnSelect: false,
      }),
      timeField: {},
    });
    await focusOn('2026-11-14');
    popup()!.querySelector<HTMLInputElement>('[aria-label="Time"] input')!.focus();
    await userEvent.keyboard('{Backspace}');
    await leave();
    expect(commits(log)).toEqual([]);
    await userEvent.click(dayButton('2026-11-20'));
    await settle();
    expect(commits(log)).toEqual(['commit 2026-11-20T09:30:00 day-press click']);
  });
});
