import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { DateFieldRootCommitEventDetails } from '@vase-ui/vue/date-field';
import { pasteText } from '../../test/clipboard';
import DateFields from '../../test/fixtures/DateFields.vue';
import { mount, settle } from '../../test/render';

type Props = Record<string, unknown>;

const day = (text: string) => Temporal.PlainDate.from(text);

/** A field that writes each `update` and each commit in `log`. With `modelValue`, it has `v-model`. */
function logged(log: string[], props: Props) {
  const field = reactive<Props>({
    locale: 'en-US',
    'onUpdate:modelValue': (value: unknown) => {
      log.push(`update ${String(value)}`);
      if ('modelValue' in props) field.modelValue = value;
    },
    onValueCommitted: (value: unknown, details: DateFieldRootCommitEventDetails) =>
      log.push(`commit ${String(value)} ${details.reason} ${details.event.type}`),
    ...props,
  });
  return field;
}

async function mountField(field: Props) {
  const { root, exposed } = mount(DateFields, { fields: [field], clear: 'Clear' });
  await nextTick();
  const query = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const segment = (type: string) => query<HTMLInputElement>(`[data-type="${type}"]`);
  return {
    form: query<HTMLFormElement>('form'),
    formInput: query<HTMLInputElement>('input[aria-hidden]'),
    clearButton: query('button[aria-label="Clear"]'),
    clear: () => exposed.roots[0].clear(),
    segment,
    async type(unit: string, keys: string) {
      segment(unit).focus();
      await userEvent.keyboard(keys);
    },
    async leave() {
      query('button[type=submit]').focus();
      await settle();
    },
  };
}

const commits = (log: string[]) => log.filter((line) => line.startsWith('commit'));

describe('the end of an entry', () => {
  test.each(['modelValue', 'defaultValue'])(
    'a typed year gives one commit when the focus leaves a field with `%s`',
    async (prop) => {
      const log: string[] = [];
      const { type, leave } = await mountField(logged(log, { [prop]: day('2026-11-14') }));
      await type('year', '2027');
      await type('month', '{ArrowLeft}{ArrowRight}');
      expect(log).toEqual([
        'update 0002-11-14',
        'update 0020-11-14',
        'update 0202-11-14',
        'update 2027-11-14',
      ]);
      await leave();
      expect(log.slice(4)).toEqual(['commit 2027-11-14 input-blur focusout']);
      await type('year', '{ArrowLeft}');
      await leave();
      expect(log).toHaveLength(5);
    },
  );

  test('arrows, a paste and an empty field commit when the focus leaves', async () => {
    const log: string[] = [];
    const { type, leave, segment } = await mountField(
      logged(log, { modelValue: day('2026-11-14') }),
    );
    await type('day', '{ArrowUp}{ArrowUp}');
    await leave();
    segment('day').focus();
    await pasteText(segment('day'), '2027-03-14');
    await leave();
    for (const unit of ['month', 'day', 'year']) await type(unit, '{Backspace}');
    await leave();
    expect(commits(log)).toEqual([
      'commit 2026-11-16 input-blur focusout',
      'commit 2027-03-14 input-blur focusout',
      'commit null input-blur focusout',
    ]);
  });

  test('Enter commits before the form submits, and the focus that leaves later commits nothing', async () => {
    const log: string[] = [];
    const { type, leave, form } = await mountField(logged(log, { modelValue: day('2026-11-14') }));
    form.addEventListener('submit', () => log.push('submit'));
    await type('day', '15{Enter}{Enter}');
    await leave();
    expect(log).toEqual([
      'update 2026-11-01',
      'update 2026-11-15',
      'commit 2026-11-15 keyboard keydown',
      'submit',
      'submit',
    ]);
  });

  test('Clear and a fill of the form input commit at once', async () => {
    const log: string[] = [];
    const { clearButton, formInput, leave } = await mountField(
      logged(log, { modelValue: day('2026-11-14') }),
    );
    await userEvent.click(clearButton);
    await leave();
    formInput.value = '2027-03-14';
    formInput.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(log).toEqual([
      'update null',
      'commit null clear-press click',
      'update 2027-03-14',
      'commit 2027-03-14 input-change input',
    ]);
  });

  test('a value outside `min` and `max` commits', async () => {
    const log: string[] = [];
    const { type, leave } = await mountField(
      logged(log, { modelValue: day('2026-11-14'), max: day('2026-11-20') }),
    );
    await type('day', '28');
    await leave();
    expect(commits(log)).toEqual(['commit 2026-11-28 input-blur focusout']);
  });
});

describe('no commit', () => {
  test('an entry that ends on its first value', async () => {
    const log: string[] = [];
    const { type, leave } = await mountField(logged(log, { modelValue: day('2026-11-14') }));
    await type('day', '{ArrowUp}{ArrowDown}');
    await leave();
    expect(log).toEqual(['update 2026-11-15', 'update 2026-11-14']);
  });

  test.each(['modelValue', 'defaultValue'])(
    'a reset of the form or `clear()` in an entry of a field with `%s`',
    async (prop) => {
      const log: string[] = [];
      const { type, leave, form, clear } = await mountField(
        logged(log, { [prop]: day('2026-11-14') }),
      );
      await type('day', '{ArrowUp}');
      form.reset();
      await settle();
      await leave();
      await type('day', '{ArrowUp}');
      clear();
      await leave();
      expect(commits(log)).toEqual([]);
    },
  );

  test('`clear()` or a reset of a partial entry', async () => {
    const log: string[] = [];
    const { type, leave, form, clear } = await mountField(
      logged(log, { defaultValue: day('2026-11-14') }),
    );
    await type('day', '{Backspace}');
    clear();
    await leave();
    form.reset();
    await settle();
    await type('day', '{Backspace}');
    form.reset();
    await settle();
    await leave();
    expect(commits(log)).toEqual([]);
  });

  test('a value of the parent, which the next entry compares with', async () => {
    const log: string[] = [];
    const field = logged(log, { modelValue: day('2026-11-14') });
    const { type, leave } = await mountField(field);
    await type('day', '{ArrowUp}');
    field.modelValue = day('2026-11-20');
    await settle();
    await leave();
    expect(commits(log)).toEqual([]);
    await type('day', '{ArrowUp}');
    await type('day', '{ArrowDown}');
    await leave();
    expect(commits(log)).toEqual([]);
    await type('day', '14');
    await leave();
    expect(commits(log)).toEqual(['commit 2026-11-14 input-blur focusout']);
  });

  test('a change that a controlled parent refuses', async () => {
    const log: string[] = [];
    const { type, leave, clearButton } = await mountField(
      logged(log, { modelValue: day('2026-11-14'), 'onUpdate:modelValue': () => {} }),
    );
    await type('day', '15{Enter}');
    await userEvent.click(clearButton);
    await leave();
    expect(log).toEqual([]);
  });
});

test('the answer of a parent that corrects or delays a change is a part of the entry', async () => {
  const log: string[] = [];
  const last = day('2026-11-20');
  const field = logged(log, { modelValue: day('2026-11-14') });
  field['onUpdate:modelValue'] = (value: Temporal.PlainDate) => {
    if (field.delay) setTimeout(() => (field.modelValue = value));
    else field.modelValue = Temporal.PlainDate.compare(value, last) > 0 ? last : value;
  };
  const { type, leave } = await mountField(field);
  await type('day', '28');
  await leave();
  expect(log).toEqual(['commit 2026-11-20 input-blur focusout']);
  field.delay = true;
  await type('day', '{ArrowDown}');
  await settle();
  await leave();
  expect(log.slice(1)).toEqual(['commit 2026-11-19 input-blur focusout']);
});

describe('a partial entry', () => {
  test.each(['modelValue', 'defaultValue'])(
    'commits nothing in a field with `%s` until the date is whole and another one',
    async (prop) => {
      const log: string[] = [];
      const { type, leave } = await mountField(logged(log, { [prop]: day('2026-12-26') }));
      await type('day', '{Backspace}{Enter}');
      await leave();
      expect(log).toEqual(['update null']);
      await type('day', '26');
      await leave();
      expect(commits(log)).toEqual([]);
      await type('day', '{Backspace}');
      await leave();
      await type('day', '27');
      await leave();
      expect(commits(log)).toEqual(['commit 2026-12-27 input-blur focusout']);
    },
  );

  test('commits `null` at a press on Clear', async () => {
    const log: string[] = [];
    const { type, leave, clearButton } = await mountField(
      logged(log, { modelValue: day('2026-12-26') }),
    );
    await type('day', '{Backspace}');
    await leave();
    await userEvent.click(clearButton);
    await leave();
    expect(log).toEqual(['update null', 'commit null clear-press click']);
  });
});
