import { describe, expect, onTestFinished, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import type { CheckboxChangeEventDetails } from '@vase-ui/vue/checkbox';
import { dataAttributes, leave } from '../../test/field';
import AppleGroup from '../../test/fixtures/AppleGroup.vue';
import GroupInFieldset from '../../test/fixtures/GroupInFieldset.vue';
import { mount, settle } from '../../test/render';

type Item = {
  key: string;
  value?: string;
  parent?: boolean;
  attrs?: Record<string, unknown>;
  item?: Record<string, unknown>;
};

const apples = (...keys: string[]): Item[] => keys.map((key) => ({ key, value: key }));
const parent: Item = { key: 'all', parent: true };

async function mountGroup(props: {
  group?: Record<string, unknown>;
  items: Item[];
  field?: Record<string, unknown>;
  form?: Record<string, unknown>;
}) {
  const { root, exposed } = mount(AppleGroup, props);
  await nextTick();
  return {
    root,
    exposed,
    group: root.querySelector<HTMLElement>('[role=group]')!,
    box: (key: string) => root.querySelector<HTMLInputElement>(`#${key}`)!,
    checked: () =>
      [...root.querySelectorAll<HTMLInputElement>('input:checked')].map((box) => box.id),
    submit: () => root.querySelector<HTMLButtonElement>('button[type=submit]')!.click(),
  };
}

/** `v-model` on a group that writes each event in `log`. */
function groupModel(log: string[], modelValue: unknown, write = true) {
  const group = reactive<Record<string, unknown>>({
    modelValue,
    onValueChange: (value: string[]) => log.push(`valueChange ${value.join(',')}`),
  });
  group['onUpdate:modelValue'] = (value: string[]) => {
    log.push(`group ${value.join(',')}`);
    if (write) group.modelValue = value;
  };
  return group;
}

function recordBox(log: string[], name: string, attrs: Record<string, unknown> = {}) {
  return reactive<Record<string, unknown>>({
    onCheckedChange: (checked: boolean) => log.push(`${name} checkedChange ${checked}`),
    'onUpdate:modelValue': (checked: boolean) => log.push(`${name} ${checked}`),
    ...attrs,
  });
}

describe('the group', () => {
  test('is a div with role group and the attributes of the developer; disabled wins over its checkboxes', async () => {
    const attrs = reactive<Record<string, unknown>>({ class: 'Apples', 'aria-label': 'Apples' });
    const { root, exposed, group, box } = await mountGroup({
      group: attrs,
      items: [{ key: 'fuji', value: 'fuji', attrs: { disabled: false } }],
    });
    expect(group.tagName).toBe('DIV');
    expect(group).toHaveClass('Apples');
    expect(group).not.toHaveAttribute('aria-labelledby');
    expect(exposed.group.element).toBe(group);
    attrs.disabled = true;
    await nextTick();
    expect(group).toHaveAttribute('data-disabled');
    expect(group).not.toHaveAttribute('aria-disabled');
    expect(root.querySelector('.state')).toHaveTextContent('true');
    expect(box('fuji').matches(':disabled')).toBe(true);
  });

  test('a press adds the value at the end or removes it; the events come in order with one details object', async () => {
    const log: string[] = [];
    const details: CheckboxChangeEventDetails[] = [];
    const first = ['fuji'];
    const group = groupModel(log, first);
    group.onValueChange = (value: string[], given: CheckboxChangeEventDetails) => {
      log.push(`valueChange ${value.join(',')}`);
      details.push(given);
    };
    const gala = recordBox(log, 'gala', {
      onCheckedChange: (checked: boolean, given: CheckboxChangeEventDetails) => {
        log.push(`gala checkedChange ${checked}`);
        details.push(given);
      },
    });
    const { box } = await mountGroup({
      group,
      items: [
        { key: 'fuji', value: 'fuji' },
        { key: 'gala', value: 'gala', attrs: gala },
      ],
    });
    box('gala').click();
    expect(log).toEqual([
      'gala checkedChange true',
      'valueChange fuji,gala',
      'group fuji,gala',
      'gala true',
    ]);
    expect(details[0]).toBe(details[1]);
    expect(first).toEqual(['fuji']);
    await nextTick();
    box('fuji').click();
    expect(group.modelValue).toEqual(['gala']);
  });

  test('an empty string is a value; a defaultValue of null is empty; a value that no checkbox has fills the field', async () => {
    const empty = await mountGroup({
      group: { defaultValue: [''] },
      items: [{ key: 'none', value: '' }, ...apples('fuji')],
    });
    expect(empty.checked()).toEqual(['none']);
    empty.box('none').click();
    await nextTick();
    expect(empty.checked()).toEqual([]);
    const log: string[] = [];
    const nothing = await mountGroup({
      group: { defaultValue: null, onValueChange: (value: string[]) => log.push(value.join(',')) },
      items: apples('fuji'),
    });
    nothing.box('fuji').click();
    expect(log).toEqual(['fuji']);
    const { group, box } = await mountGroup({
      group: { defaultValue: ['pink'] },
      items: apples('fuji'),
      field: {},
    });
    expect(group).toHaveAttribute('data-filled');
    box('fuji').click();
    box('fuji').click();
    await nextTick();
    expect(group).toHaveAttribute('data-filled');
  });

  test('VUE-35: a controlled group shows its prop again, follows a change in place, and null is empty', async () => {
    const log: string[] = [];
    const group = groupModel(log, null, false);
    const { box, checked } = await mountGroup({ group, items: apples('fuji', 'gala') });
    box('fuji').click();
    await settle();
    expect(log).toEqual(['valueChange fuji', 'group fuji']);
    expect(checked()).toEqual([]);
    const value = reactive(['fuji']);
    group.modelValue = value;
    await nextTick();
    value.push('gala');
    await nextTick();
    expect(checked()).toEqual(['fuji', 'gala']);
    group.modelValue = undefined;
    await nextTick();
    expect(checked()).toEqual(['fuji', 'gala']);
    box('gala').click();
    await nextTick();
    expect(checked()).toEqual(['fuji']);
  });

  test('a cancel in checkedChange or in valueChange keeps every state', async () => {
    const log: string[] = [];
    const group = groupModel(log, []);
    group.onValueChange = (value: string[], details: CheckboxChangeEventDetails) => {
      log.push(`valueChange ${value.join(',')}`);
      if (value.includes('gala')) details.cancel();
    };
    const fuji = recordBox(log, 'fuji', {
      onCheckedChange: (checked: boolean, details: CheckboxChangeEventDetails) => {
        log.push(`fuji checkedChange ${checked}`);
        details.cancel();
      },
    });
    const { box, checked } = await mountGroup({
      group,
      items: [
        { key: 'fuji', value: 'fuji', attrs: fuji },
        { key: 'gala', value: 'gala', attrs: recordBox(log, 'gala') },
      ],
    });
    box('fuji').click();
    box('gala').click();
    await settle();
    expect(log).toEqual(['fuji checkedChange true', 'gala checkedChange true', 'valueChange gala']);
    expect(checked()).toEqual([]);
  });

  test('VUE-210: a checkbox with a name and no value is no item of the group: the value of the group does not change with it', async () => {
    const log: string[] = [];
    const group = groupModel(log, ['fuji']);
    const { box, checked } = await mountGroup({
      group,
      items: [
        { key: 'fuji', value: 'fuji' },
        { key: 'other', attrs: { name: 'other' } },
      ],
    });
    box('other').click();
    await nextTick();
    expect(checked()).toEqual(['fuji', 'other']);
    expect(group.modelValue).toEqual(['fuji']);
    expect(log).toEqual([]);
  });

  test('VUE-42: a checkbox with no value keeps its own state, a value with no checkbox stays, and a checkbox emits only for its press', async () => {
    const log: string[] = [];
    const group = groupModel(log, ['fuji', 'pink']);
    const items = reactive<Item[]>([
      { key: 'fuji', value: 'fuji', attrs: recordBox(log, 'fuji') },
      { key: 'gala', value: 'gala' },
      { key: 'other' },
    ]);
    const { box, checked } = await mountGroup({ group, items });
    box('other').click();
    await nextTick();
    expect(checked()).toEqual(['fuji', 'other']);
    expect(group.modelValue).toEqual(['fuji', 'pink']);
    box('gala').click();
    expect(group.modelValue).toEqual(['fuji', 'pink', 'gala']);
    items.splice(1, 1);
    await nextTick();
    expect(group.modelValue).toEqual(['fuji', 'pink', 'gala']);
    items.push({ key: 'gala', value: 'gala' });
    await nextTick();
    expect(box('gala').checked).toBe(true);
    log.length = 0;
    group.modelValue = [];
    await nextTick();
    expect(log).toEqual([]);
    expect(box('fuji').checked).toBe(false);
  });
});

describe('the parent checkbox', () => {
  test('is unchecked, indeterminate or checked from allValues; another value does not count and stays', async () => {
    const { box } = await mountGroup({
      group: { allValues: ['fuji', 'gala'], defaultValue: ['pink'] },
      items: [parent, ...apples('fuji', 'gala', 'pink')],
    });
    const all = box('all');
    expect(all.checked).toBe(false);
    expect(all.indeterminate).toBe(false);
    box('fuji').click();
    await nextTick();
    expect(all.indeterminate).toBe(true);
    expect(all).toHaveAttribute('data-indeterminate');
    box('gala').click();
    await nextTick();
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);
    all.click();
    await settle();
    expect(box('fuji').checked).toBe(false);
    expect(box('pink').checked).toBe(true);
  });

  test('ticks all, unticks all, and gives the selection back; a press on a child starts again; a cancel does not advance', async () => {
    const log: string[] = [];
    const cancel = { next: false };
    const all = recordBox(log, 'all', {
      onCheckedChange: (checked: boolean, details: CheckboxChangeEventDetails) => {
        log.push(`all checkedChange ${checked}`);
        if (cancel.next) details.cancel();
      },
    });
    const group = groupModel(log, ['fuji']);
    group.allValues = ['fuji', 'gala', 'pink'];
    const { box, checked } = await mountGroup({
      group,
      items: [{ ...parent, attrs: all }, ...apples('fuji', 'gala', 'pink')],
    });
    const press = async () => {
      box('all').click();
      await settle();
      return checked().filter((id) => id !== 'all');
    };
    expect(await press()).toEqual(['fuji', 'gala', 'pink']);
    expect(await press()).toEqual([]);
    log.length = 0;
    expect(await press()).toEqual(['fuji']);
    // The browser checked the parent, but the selection makes it indeterminate and not checked.
    expect(log).toEqual(['all checkedChange false', 'valueChange fuji', 'group fuji', 'all false']);
    cancel.next = true;
    log.length = 0;
    expect(await press()).toEqual(['fuji']);
    expect(log).toEqual(['all checkedChange true']);
    cancel.next = false;
    expect(await press()).toEqual(['fuji', 'gala', 'pink']);
    box('gala').click();
    await settle();
    expect(await press()).toEqual(['fuji', 'gala', 'pink']);
    expect(await press()).toEqual([]);
    expect(await press()).toEqual(['fuji', 'pink']);
  });

  test('the indeterminate prop makes the parent indeterminate, also with no checked child', async () => {
    const { box } = await mountGroup({
      group: { modelValue: [], allValues: ['fuji'] },
      items: [{ ...parent, attrs: { indeterminate: true } }, ...apples('fuji')],
    });
    expect(box('all').indeterminate).toBe(true);
    expect(box('all')).toHaveAttribute('data-indeterminate');
  });

  test('a press on a child that a listener cancels does not change the selection that the parent gives back', async () => {
    const group = reactive<Record<string, unknown>>({
      allValues: ['fuji', 'gala', 'pink'],
      defaultValue: ['fuji'],
      onValueChange: (value: string[], details: CheckboxChangeEventDetails) => {
        if (value.includes('gala') && value.length === 2) details.cancel();
      },
    });
    const { box, checked } = await mountGroup({
      group,
      items: [parent, ...apples('fuji', 'gala', 'pink')],
    });
    box('gala').click();
    await settle();
    const children = () => checked().filter((id) => id !== 'all');
    expect(children()).toEqual(['fuji']);
    for (const expected of [['fuji', 'gala', 'pink'], [], ['fuji']]) {
      box('all').click();
      await settle();
      expect(children()).toEqual(expected);
    }
  });

  describe('the cycle', () => {
    const everyApple = ['fuji', 'gala', 'pink'];

    /** The children that are checked after each step: a press on a checkbox, or a change of a prop. */
    async function mountSteps(
      modelValue: string[] = [],
      { disabled = [], answer }: { disabled?: string[]; answer?: (value: string[]) => void } = {},
    ) {
      const asked: string[][] = [];
      const group = groupModel([], modelValue);
      group.allValues = everyApple;
      group.onValueChange = (value: string[]) => asked.push(value);
      if (answer) group['onUpdate:modelValue'] = answer;
      const all = reactive<Record<string, unknown>>({});
      const items = reactive<Item[]>([
        { ...parent, attrs: all },
        ...everyApple.map((key) => ({
          key,
          value: key,
          attrs: { disabled: disabled.includes(key) },
        })),
      ]);
      const { box, checked } = await mountGroup({ group, items });
      const shown = async () => {
        await settle();
        return checked().filter((id) => id !== 'all');
      };
      return {
        group,
        all,
        /** The value of each `valueChange`. */
        asked,
        press(key = 'all') {
          box(key).click();
          return shown();
        },
        set(value: string[]) {
          group.modelValue = value;
          return shown();
        },
        disable(...keys: string[]) {
          for (const item of items) item.attrs!.disabled = keys.includes(item.key);
          return shown();
        },
      };
    }

    test.each([
      ['before a press', []],
      ['after a press on a child', ['fuji']],
      ['after the parent ticked all', ['fuji', 'all']],
      ['after the parent unticked all', ['fuji', 'all', 'all']],
    ])('gives back the selection of a value %s', async (_, presses) => {
      const { press, set } = await mountSteps();
      for (const key of presses) await press(key);
      expect(await set(['gala'])).toEqual(['gala']);
      expect(await press()).toEqual(everyApple);
      expect(await press()).toEqual([]);
      expect(await press()).toEqual(['gala']);
    });

    test.each([
      ['that a press on a child made', ['fuji']],
      ['that the parent gave back', ['fuji', 'all', 'all', 'all']],
    ])('gives back no selection %s and the parent component cleared', async (_, presses) => {
      const { press, set } = await mountSteps();
      for (const key of presses) await press(key);
      expect(await set([])).toEqual([]);
      expect(await press()).toEqual(everyApple);
      expect(await press()).toEqual([]);
      expect(await press()).toEqual(everyApple);
    });

    test('asks again for a selection that the parent component refused', async () => {
      const { group, press } = await mountSteps(['fuji']);
      await press();
      expect(await press()).toEqual([]);
      const write = group['onUpdate:modelValue'];
      group['onUpdate:modelValue'] = () => {};
      await nextTick();
      expect(await press()).toEqual([]);
      group['onUpdate:modelValue'] = write;
      await nextTick();
      expect(await press()).toEqual(['fuji']);
    });

    test.each([
      ['an empty', [], everyApple],
      ['a full', everyApple, []],
      ['a mixed', ['fuji'], everyApple],
    ])('asks again when %s group keeps its value in a new array', async (_, first, next) => {
      const { group, asked, press } = await mountSteps(first, {
        answer(value) {
          group.modelValue = asked.length === 1 ? [...first] : value;
        },
      });
      expect(await press()).toEqual(first);
      expect(await press()).toEqual(next);
      expect(asked).toEqual([next, next]);
    });

    test('gives the selection back in its sequence, and ticks all in the sequence of allValues', async () => {
      const { asked, press } = await mountSteps(['pink', 'fuji']);
      for (let i = 0; i < 3; i++) await press();
      expect(asked).toEqual([everyApple, [], ['pink', 'fuji']]);
    });

    test('goes on when the parent component keeps some of the value', async () => {
      const { group, press } = await mountSteps(['fuji'], {
        answer: (value) => (group.modelValue = value.filter((v) => v !== 'pink')),
      });
      for (let i = 0; i < 2; i++) {
        expect(await press()).toEqual(['fuji', 'gala']);
        expect(await press()).toEqual([]);
        expect(await press()).toEqual(['fuji']);
      }
    });

    test('gives back the selection of a child whose value arrives after a press on the parent', async () => {
      const values: string[][] = [];
      const { press, set } = await mountSteps([], { answer: (value) => values.push(value) });
      const arrive = () => set(values.shift()!);
      await press('fuji');
      expect(await press()).toEqual([]);
      expect(await arrive()).toEqual(['fuji']);
      expect(await arrive()).toEqual(everyApple);
      await press();
      expect(await arrive()).toEqual([]);
      await press();
      expect(await arrive()).toEqual(['fuji']);
    });

    test('goes on after the same children in another sequence or in a new array', async () => {
      const { press, set } = await mountSteps(['fuji']);
      await press();
      expect(await set(['pink', 'gala', 'fuji'])).toEqual(everyApple);
      expect(await press()).toEqual([]);
      await set([]);
      expect(await press()).toEqual(['fuji']);
    });

    test('goes on after a child that the parent component unticked and ticked again', async () => {
      const { press, set } = await mountSteps(['fuji']);
      await press();
      await set(['fuji', 'pink']);
      await set(['fuji', 'pink', 'gala']);
      expect(await press()).toEqual([]);
      expect(await press()).toEqual(['fuji']);
    });

    test('ticks all after a child was ticked and unticked', async () => {
      const { press } = await mountSteps(['fuji']);
      for (const key of ['all', 'all', 'gala', 'gala']) await press(key);
      expect(await press()).toEqual(everyApple);
    });

    test.each([
      { title: 'a child became disabled while all are ticked', presses: 1, next: ['fuji'] },
      { title: 'a child became disabled while none is ticked', presses: 2, next: ['gala', 'pink'] },
    ])('leaves the child as it is when $title', async ({ presses, next }) => {
      const { press, disable } = await mountSteps(['fuji']);
      for (let i = 0; i < presses; i++) await press();
      await disable('fuji');
      expect(await press()).toEqual(next);
    });

    test('gives the selection back around a disabled child', async () => {
      const { press, disable } = await mountSteps(['fuji']);
      await press();
      await disable('gala');
      expect(await press()).toEqual(['gala']);
      expect(await press()).toEqual(['fuji', 'gala']);
    });

    test('ticks a child that became enabled after a press', async () => {
      const { press, disable } = await mountSteps([], { disabled: ['pink'] });
      expect(await press()).toEqual(['fuji', 'gala']);
      await disable();
      expect(await press()).toEqual(everyApple);
    });

    test('gives back the selection of a disabled child that became enabled', async () => {
      const { press, disable } = await mountSteps(['pink'], { disabled: ['pink'] });
      expect(await press()).toEqual(everyApple);
      await disable();
      expect(await press()).toEqual([]);
      expect(await press()).toEqual(['pink']);
    });

    test('ticks each child of a longer or a shorter allValues after it unticked all', async () => {
      const { group, press } = await mountSteps(['fuji', 'gala']);
      group.allValues = ['fuji', 'gala'];
      await nextTick();
      expect(await press()).toEqual([]);
      group.allValues = everyApple;
      await nextTick();
      expect(await press()).toEqual(everyApple);
      expect(await press()).toEqual([]);
      group.allValues = ['fuji', 'gala'];
      await nextTick();
      expect(await press()).toEqual(['fuji', 'gala']);
    });

    describe('with the indeterminate prop on the parent', () => {
      test('ticks all from none, and then forgets the selection', async () => {
        const { all, press } = await mountSteps(['fuji']);
        await press();
        expect(await press()).toEqual([]);
        all.indeterminate = true;
        await nextTick();
        expect(await press()).toEqual(everyApple);
        all.indeterminate = false;
        await nextTick();
        expect(await press()).toEqual([]);
        expect(await press()).toEqual(everyApple);
      });

      test('keeps the selection when no press came, or when a listener cancelled the press', async () => {
        const { group, all, press } = await mountSteps(['fuji']);
        const cancel = { next: true };
        await press();
        expect(await press()).toEqual([]);
        all.indeterminate = true;
        group.onValueChange = (_: string[], details: CheckboxChangeEventDetails) => {
          if (cancel.next) details.cancel();
        };
        await nextTick();
        expect(await press()).toEqual([]);
        all.indeterminate = false;
        cancel.next = false;
        await nextTick();
        expect(await press()).toEqual(['fuji']);
      });

      test('unticks all when no more child can be ticked', async () => {
        const { all, press } = await mountSteps(['gala'], { disabled: ['fuji'] });
        expect(await press()).toEqual(['gala', 'pink']);
        all.indeterminate = true;
        await nextTick();
        expect(await press()).toEqual([]);
        all.indeterminate = false;
        await nextTick();
        expect(await press()).toEqual(['gala']);
      });
    });
  });

  test('a disabled child keeps its state, also when it becomes disabled after the mount', async () => {
    const gala = reactive<Record<string, unknown>>({});
    const { box, checked } = await mountGroup({
      group: { allValues: ['fuji', 'gala', 'pink'], defaultValue: ['fuji'] },
      items: [
        parent,
        { key: 'fuji', value: 'fuji', attrs: { disabled: true } },
        { key: 'gala', value: 'gala', attrs: gala },
        { key: 'pink', value: 'pink' },
      ],
    });
    gala.disabled = true;
    await nextTick();
    box('all').click();
    await settle();
    expect(checked()).toEqual(['fuji', 'pink']);
    expect(box('all').indeterminate).toBe(true);
    box('all').click();
    await settle();
    expect(checked()).toEqual(['fuji']);
  });

  test('VUE-153: a disabled child keeps its state after another child with its value unmounts', async () => {
    const items = reactive<Item[]>([
      parent,
      { key: 'gala1', value: 'gala', attrs: { disabled: true } },
      { key: 'gala2', value: 'gala' },
      { key: 'pink', value: 'pink' },
    ]);
    const { box, checked } = await mountGroup({
      group: { allValues: ['gala', 'pink'], defaultValue: ['gala'] },
      items,
    });
    items.splice(2, 1);
    await nextTick();
    box('all').click();
    await settle();
    expect(checked()).toContain('gala1');
    expect(box('pink').checked).toBe(true);
    box('all').click();
    await settle();
    expect(checked()).toContain('gala1');
    expect(box('pink').checked).toBe(false);
  });

  test('emits its new state, has no name, and names its children in aria-controls in the order of allValues', async () => {
    const log: string[] = [];
    const items = reactive<Item[]>([
      { ...parent, attrs: recordBox(log, 'all', { name: 'all' }) },
      { key: 'gala', value: 'gala', attrs: recordBox(log, 'gala') },
      { key: 'fuji', value: 'fuji', attrs: reactive({}) },
    ]);
    const group = groupModel(log, []);
    group.allValues = ['fuji', 'gala'];
    const { box } = await mountGroup({ group, items, field: { name: 'apples' } });
    const all = box('all');
    all.click();
    expect(log).toEqual([
      'all checkedChange true',
      'valueChange fuji,gala',
      'group fuji,gala',
      'all true',
    ]);
    expect(all).not.toHaveAttribute('name');
    expect(all).toHaveAttribute('aria-controls', 'fuji gala');
    items[2]!.attrs!.id = 'red';
    await nextTick();
    expect(all).toHaveAttribute('aria-controls', 'red gala');
    items.splice(1, 1);
    await nextTick();
    expect(all).toHaveAttribute('aria-controls', 'red');
  });
});

describe('in a native form', () => {
  test('each checked, enabled checkbox gives an entry with the name of the field; the parent gives none', async () => {
    const { root, box } = await mountGroup({
      group: { allValues: ['fuji', 'gala'], defaultValue: ['fuji'] },
      items: [parent, ...apples('fuji', 'gala')],
      field: { name: 'apples' },
    });
    box('gala').click();
    await nextTick();
    expect([...new FormData(root.querySelector('form')!)]).toEqual([
      ['apples', 'fuji'],
      ['apples', 'gala'],
    ]);
  });

  test('a reset gives the defaultValue of the reset, after a change of it', async () => {
    const log: string[] = [];
    const group = reactive<Record<string, unknown>>({
      defaultValue: ['fuji'],
      'onUpdate:modelValue': (value: string[]) => log.push(`group ${value.join(',')}`),
    });
    const { root, checked } = await mountGroup({ group, items: apples('fuji', 'gala') });
    group.defaultValue = ['gala'];
    await nextTick();
    expect(checked()).toEqual(['fuji']);
    root.querySelector('form')!.reset();
    await settle();
    expect(checked()).toEqual(['gala']);
    expect(log).toEqual(['group gala']);
  });

  test('a reset gives the first value with one update:modelValue, and starts the cycle of the parent again', async () => {
    const log: string[] = [];
    const group = groupModel(log, ['fuji'], false);
    group.allValues = ['fuji', 'gala'];
    const { root, box, checked } = await mountGroup({
      group,
      items: [parent, ...apples('fuji', 'gala')],
    });
    const form = root.querySelector('form')!;
    form.reset();
    await settle();
    expect(log).toEqual([]);
    box('gala').click();
    group.modelValue = ['gala'];
    await nextTick();
    log.length = 0;
    form.reset();
    await settle();
    expect(log).toEqual(['group fuji']);
    group.modelValue = ['fuji'];
    group['onUpdate:modelValue'] = (value: string[]) => (group.modelValue = value);
    await nextTick();
    box('all').click();
    await settle();
    box('all').click();
    await settle();
    box('all').click();
    await settle();
    expect(checked()).toEqual(['fuji']);
  });

  test('a reset of each form that owns a checkbox of the group gives the first value with one update:modelValue', async () => {
    const other = document.body.appendChild(document.createElement('form'));
    other.id = 'other-form';
    onTestFinished(() => other.remove());
    const log: string[] = [];
    const group = groupModel(log, ['fuji']);
    const { root } = await mountGroup({
      group,
      items: [...apples('fuji'), { key: 'gala', value: 'gala', attrs: { form: 'other-form' } }],
    });
    for (const form of [root.querySelector('form')!, other]) {
      group.modelValue = ['gala'];
      await nextTick();
      form.reset();
      await settle();
      expect(log.splice(0)).toEqual(['group fuji']);
    }
  });

  test('a reset gives the first value while only the parent checkbox is mounted', async () => {
    const log: string[] = [];
    const { root, box } = await mountGroup({
      group: { ...groupModel(log, undefined, false), allValues: ['fuji', 'gala'] },
      items: [parent],
    });
    box('all').click();
    await settle();
    log.length = 0;
    root.querySelector('form')!.reset();
    await settle();
    expect(log).toEqual(['group ']);
    expect(box('all')).not.toBeChecked();
  });

  test('a reset that keeps the value starts the cycle of the parent again', async () => {
    const { root, box, checked } = await mountGroup({
      group: { allValues: ['fuji', 'gala'] },
      items: [parent, ...apples('fuji', 'gala')],
    });
    for (const key of ['fuji', 'all', 'all']) {
      box(key).click();
      await settle();
    }
    expect(checked()).toEqual([]);
    root.querySelector('form')!.reset();
    await settle();
    for (const expected of [['all', 'fuji', 'gala'], [], ['all', 'fuji', 'gala']]) {
      box('all').click();
      await settle();
      expect(checked()).toEqual(expected);
    }
  });

  test.each([
    { edit: 'push', change: (value: string[]) => value.push('gala'), shown: ['fuji', 'gala'] },
    { edit: 'splice', change: (value: string[]) => value.splice(0, 1, 'gala'), shown: ['gala'] },
  ])(
    'a reset gives a controlled group the value of its mount, also after a $edit on the array of the model',
    async ({ change, shown }) => {
      const log: string[] = [];
      const group = groupModel(log, ['fuji']);
      const { root, checked } = await mountGroup({ group, items: apples('fuji', 'gala') });
      change(group.modelValue as string[]);
      await nextTick();
      expect(checked()).toEqual(shown);
      root.querySelector('form')!.reset();
      await settle();
      expect(log).toEqual(['group fuji']);
      expect(checked()).toEqual(['fuji']);
    },
  );
});

describe('in a field', () => {
  test('aria-describedby of the developer comes before the ids of the field, on the group and on a checkbox', async () => {
    const { group, box } = await mountGroup({
      group: { 'aria-describedby': 'group-hint' },
      items: [{ key: 'fuji', value: 'fuji', attrs: { 'aria-describedby': 'hint' } }],
      field: {},
    });
    expect(group).toHaveAttribute('aria-describedby', 'group-hint description');
    expect(box('fuji')).toHaveAttribute('aria-describedby', 'hint description');
  });

  test('the label names the group with aria-labelledby and has no for; the descriptions describe the group and each checkbox', async () => {
    const { root, group, box } = await mountGroup({ items: apples('fuji'), field: {} });
    const label = root.querySelector('label')!;
    expect(label).not.toHaveAttribute('for');
    expect(group).toHaveAttribute('aria-labelledby', label.id);
    expect(group).toHaveAttribute('aria-describedby', 'description');
    expect(box('fuji')).toHaveAttribute('aria-describedby', 'description');
    const disabled = await mountGroup({ items: apples('gala'), field: { disabled: true } });
    expect(disabled.group).toHaveAttribute('data-disabled');
    expect(disabled.box('gala').matches(':disabled')).toBe(true);
    const named = await mountGroup({
      group: { 'aria-label': 'Apples' },
      items: apples('gala'),
      field: {},
    });
    expect(named.group).not.toHaveAttribute('aria-labelledby');
  });

  test('the field is not dirty when the parent checkbox gives the first selection back', async () => {
    const { root, box } = await mountGroup({
      group: { defaultValue: ['gala', 'fuji'], allValues: ['fuji', 'gala', 'jazz'] },
      items: [{ key: 'all', parent: true }, ...apples('fuji', 'gala', 'jazz')],
      field: {},
    });
    const field = root.querySelector('form > div')!;
    for (const attributes of [['data-dirty', 'data-filled'], ['data-dirty'], ['data-filled']]) {
      box('all').click();
      await nextTick();
      expect(dataAttributes(field)).toEqual(attributes);
    }
  });

  test('the field gets the array: filled, and dirty while the items differ from the first ones', async () => {
    const { root, box } = await mountGroup({
      group: { defaultValue: ['fuji', 'gala'] },
      items: apples('fuji', 'gala'),
      field: {},
    });
    const field = root.querySelector('form > div')!;
    expect(dataAttributes(field)).toEqual(['data-filled']);
    box('fuji').click();
    await nextTick();
    expect(dataAttributes(field)).toEqual(['data-dirty', 'data-filled']);
    expect(dataAttributes(box('gala'))).toEqual(['data-dirty']);
    box('fuji').click();
    await nextTick();
    expect(dataAttributes(field)).toEqual(['data-filled']);
    box('fuji').click();
    box('gala').click();
    await nextTick();
    expect(dataAttributes(field)).toEqual(['data-dirty']);
  });

  test('validate gets the array one time for each press; the field is touched when the focus leaves the group', async () => {
    const validated: unknown[] = [];
    const field = reactive<Record<string, unknown>>({
      validationMode: 'change',
      validate: (value: string[]) => (validated.push([...value]), value.length ? null : 'Pick.'),
    });
    const { root, box } = await mountGroup({
      group: { allValues: ['fuji', 'gala'] },
      items: [parent, ...apples('fuji', 'gala')],
      field,
    });
    const fieldElement = root.querySelector('form > div')!;
    box('all').click();
    await settle();
    box('fuji').click();
    await settle();
    expect(validated).toEqual([['fuji', 'gala'], ['gala']]);
    box('gala').click();
    await settle();
    expect(box('fuji')).toHaveAttribute('aria-invalid', 'true');
    expect(box('gala')).toHaveAttribute('aria-invalid', 'true');
    box('fuji').focus();
    box('gala').focus();
    await settle();
    expect(fieldElement).not.toHaveAttribute('data-touched');
    await leave(box('gala'));
    expect(fieldElement).toHaveAttribute('data-touched');
  });

  test('a Form focuses the first enabled checkbox that is not the parent, or the first that fails; a press removes the error', async () => {
    const form = reactive<Record<string, unknown>>({ errors: { apples: 'Taken.' } });
    form['onUpdate:errors'] = (errors: unknown) => (form.errors = errors);
    const pink = reactive<Record<string, unknown>>({});
    const { box, submit } = await mountGroup({
      group: { allValues: ['fuji', 'gala', 'pink'] },
      items: [
        parent,
        { key: 'fuji', value: 'fuji', attrs: { disabled: true } },
        { key: 'gala', value: 'gala' },
        { key: 'pink', value: 'pink', attrs: pink },
      ],
      field: { name: 'apples' },
      form,
    });
    submit();
    expect(box('gala')).toHaveFocus();
    box('gala').click();
    await settle();
    expect(form.errors).toEqual({});
    pink.required = true;
    await nextTick();
    submit();
    expect(box('pink')).toHaveFocus();
  });

  test('VUE-78: a Form focuses the first checkbox in the document, also one that mounts later', async () => {
    const items = reactive<Item[]>(apples('gala', 'pink'));
    const { box, submit } = await mountGroup({
      items,
      field: { name: 'apples' },
      form: { errors: { apples: 'Taken.' } },
    });
    items.unshift({ key: 'fuji', value: 'fuji' });
    await nextTick();
    submit();
    expect(box('fuji')).toHaveFocus();
  });

  test('the message of validate goes on the first checkbox that counts, and leaves every checkbox', async () => {
    const field = {
      validationMode: 'change',
      validate: (value: string[]) => (value.includes('pink') ? null : 'Pick pink.'),
    };
    const { root, box } = await mountGroup({
      items: [{ key: 'fuji', value: 'fuji', attrs: { disabled: true } }, ...apples('gala', 'pink')],
      field,
    });
    box('gala').click();
    await settle();
    expect(box('gala').validationMessage).toBe('Pick pink.');
    box('pink').click();
    await settle();
    expect(root.querySelectorAll('input:invalid')).toHaveLength(0);
  });

  test('the label of a Field.Item names the parent checkbox, and a click on it ticks all', async () => {
    const { root, checked } = await mountGroup({
      group: { allValues: ['fuji', 'gala'] },
      items: [{ ...parent, item: {} }, ...apples('fuji', 'gala')],
      field: {},
    });
    const label = root.querySelector<HTMLLabelElement>('[role=group] > div label')!;
    expect(label).toHaveAttribute('for', 'all');
    await userEvent.click(label);
    expect(checked()).toEqual(['all', 'fuji', 'gala']);
  });

  test('a Field.Item gives its checkbox a label, a description and its own disabled state', async () => {
    const { root, box } = await mountGroup({
      items: [
        { key: 'fuji', value: 'fuji', item: {} },
        { key: 'gala', value: 'gala', item: { disabled: true } },
      ],
      field: {},
    });
    const [fujiItem, galaItem] = root.querySelectorAll('[role=group] > div');
    const fujiLabel = fujiItem!.querySelector('label')!;
    expect(fujiLabel).toHaveAttribute('for', 'fuji');
    expect(box('fuji')).toHaveAttribute('aria-describedby', 'description fuji-description');
    await userEvent.click(fujiLabel);
    expect(box('fuji').checked).toBe(true);
    expect(box('gala').matches(':disabled')).toBe(true);
    expect(galaItem).toHaveAttribute('data-disabled');
    expect(galaItem!.querySelector('label')).toHaveAttribute('data-disabled');
    expect(galaItem!.querySelector('p')).toHaveAttribute('data-disabled');
    expect(fujiItem).not.toHaveAttribute('data-disabled');
  });
});

describe('validation of the group', () => {
  const required = (...keys: string[]): Item[] =>
    keys.map((key) => ({ key, value: key, attrs: { required: true } }));

  test('two required checkboxes keep the error until both are checked, at a submit and in change mode', async () => {
    const submitted: unknown[] = [];
    const { root, box, submit } = await mountGroup({
      group: { defaultValue: [] },
      items: required('http', 'https'),
      field: { name: 'protocols' },
      form: { onSubmit: () => submitted.push(true) },
    });
    const field = root.querySelector('form > div')!;
    submit();
    await nextTick();
    expect(field).toHaveAttribute('data-invalid');
    expect(root.querySelector('#error')).toHaveTextContent(box('http').validationMessage);
    box('https').click();
    await settle();
    submit();
    await nextTick();
    expect(field).toHaveAttribute('data-invalid');
    box('http').click();
    await settle();
    submit();
    await nextTick();
    expect(field).toHaveAttribute('data-valid');
    expect(submitted).toHaveLength(1);

    const changes = await mountGroup({
      group: { defaultValue: [] },
      items: required('http', 'https'),
      field: { validationMode: 'change' },
    });
    const changeField = changes.root.querySelector('form > div')!;
    changes.box('https').click();
    await settle();
    expect(changeField).toHaveAttribute('data-invalid');
    changes.box('http').click();
    await settle();
    expect(changeField).toHaveAttribute('data-valid');
  });

  test('in blur mode, a leave shows the error of the unchecked required checkbox, and a press on it removes the error', async () => {
    const { root, box } = await mountGroup({
      group: { defaultValue: [] },
      items: required('http', 'https'),
      field: { validationMode: 'blur' },
    });
    const field = root.querySelector('form > div')!;
    box('https').focus();
    box('https').click();
    await settle();
    expect(field).not.toHaveAttribute('data-invalid');
    await leave(box('https'));
    expect(field).toHaveAttribute('data-invalid');
    box('http').click();
    await settle();
    expect(field).toHaveAttribute('data-valid');
  });

  test('a disabled required checkbox does not count, and the required rule stays after a checked checkbox unmounts', async () => {
    const submitted: unknown[] = [];
    const items = reactive<Item[]>([
      { key: 'https', value: 'https', attrs: { required: true } },
      { key: 'http', value: 'http', attrs: { required: true, disabled: true } },
      { key: 'ftp', value: 'ftp', attrs: { required: true } },
    ]);
    const { root, box, submit } = await mountGroup({
      group: { defaultValue: [] },
      items,
      field: { name: 'protocols' },
      form: { onSubmit: () => submitted.push(true) },
    });
    box('ftp').click();
    await settle();
    items.pop();
    await settle();
    submit();
    await nextTick();
    expect(root.querySelector('form > div')).toHaveAttribute('data-invalid');
    expect(box('https')).toHaveFocus();
    box('https').click();
    await settle();
    submit();
    expect(submitted).toHaveLength(1);
  });

  test('a submit validates the array in submit mode, and each later press validates it again', async () => {
    const validated: unknown[] = [];
    const { root, box, submit } = await mountGroup({
      group: { defaultValue: [] },
      items: apples('one', 'two', 'three'),
      field: {
        name: 'numbers',
        validate: (value: string[]) => (
          validated.push([...value]),
          value.length < 2 ? 'Pick two.' : null
        ),
      },
    });
    const invalid = () => [...root.querySelectorAll('input')].map((input) => input.ariaInvalid);
    box('two').click();
    await settle();
    expect(validated).toEqual([]);
    submit();
    await nextTick();
    expect(invalid()).toEqual(['true', 'true', 'true']);
    box('one').click();
    await settle();
    expect(validated).toEqual([['two'], ['two', 'one']]);
    expect(invalid()).toEqual([null, null, null]);
  });

  test('in change mode, a change of modelValue by the parent validates the array', async () => {
    const validated: unknown[] = [];
    const group = reactive<Record<string, unknown>>({ modelValue: [] });
    const { box } = await mountGroup({
      group,
      items: apples('one', 'two'),
      field: {
        validationMode: 'change',
        validate: (value: string[]) => (
          validated.push([...value]),
          value.includes('one') ? 'No.' : null
        ),
      },
    });
    group.modelValue = ['one'];
    await settle();
    expect(validated).toEqual([['one']]);
    expect(box('two')).toHaveAttribute('aria-invalid', 'true');
  });

  test('the message of validate leaves a checkbox that became disabled', async () => {
    const http = reactive<Record<string, unknown>>({});
    const { box } = await mountGroup({
      group: { defaultValue: [] },
      items: [{ key: 'http', value: 'http', attrs: http }, ...apples('https')],
      field: {
        validationMode: 'change',
        validate: (value: string[]) => (value.length < 2 ? 'Pick two.' : null),
      },
    });
    box('http').click();
    await settle();
    expect(box('http').validationMessage).toBe('Pick two.');
    http.disabled = true;
    await settle();
    box('https').click();
    await settle();
    expect(box('http').validity.customError).toBe(false);
  });

  test('a Form gets the checked checkboxes that are mounted, enabled and in the form; validate gets the whole value; a checkbox that another form owns does not block', async () => {
    const other = document.body.appendChild(document.createElement('form'));
    other.id = 'other-form';
    onTestFinished(() => other.remove());
    const values: unknown[] = [];
    const validated: unknown[] = [];
    const red = reactive<Record<string, unknown>>({ disabled: true });
    const pink = reactive<Record<string, unknown>>({ required: true });
    const { box, submit } = await mountGroup({
      group: { defaultValue: ['fuji', 'red', 'gala', 'gone'] },
      items: [
        { key: 'fuji', value: 'fuji', attrs: { form: 'other-form' } },
        { key: 'red', value: 'red', attrs: red },
        ...apples('gala'),
        { key: 'pink', value: 'pink', attrs: pink },
      ],
      field: {
        name: 'apples',
        validate: (value: string[], formValues: { apples: string[] }) =>
          void validated.push([[...value], formValues.apples]),
      },
      form: { onSubmit: (_event: SubmitEvent, given: unknown) => values.push(given) },
    });
    submit();
    expect(values).toEqual([]);
    expect(box('pink')).toHaveFocus();
    pink.form = 'other-form';
    await nextTick();
    submit();
    red.disabled = false;
    await nextTick();
    submit();
    expect(values).toEqual([{ apples: ['gala'] }, { apples: ['red', 'gala'] }]);
    expect(validated).toEqual([
      [['fuji', 'red', 'gala', 'gone'], ['gala']],
      [
        ['fuji', 'red', 'gala', 'gone'],
        ['red', 'gala'],
      ],
    ]);
  });
});

describe('in a fieldset', () => {
  test.each([false, true])(
    'the legend of a Fieldset.Root names the group; a disabled fieldset disables it (native fieldset: %s)',
    async (native) => {
      const scene = reactive({ disabled: false });
      const { root } = mount(GroupInFieldset, { scene, native });
      await settle();
      const group = root.querySelector('[role=group]')!;
      if (!native) expect(group).toHaveAttribute('aria-labelledby', 'legend');
      scene.disabled = true;
      await settle();
      expect(group).toHaveAttribute('data-disabled');
      expect(root.querySelector('#fuji')!.matches(':disabled')).toBe(true);
      expect(root.querySelector('#fuji')).toHaveAttribute('data-state-disabled');
      expect(root.querySelector('#alone')).toHaveAttribute('data-state-disabled');
    },
  );
});
