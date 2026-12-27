import { expect, test } from 'vitest';
import { nextTick, reactive } from 'vue';
import PartsWithName from './fixtures/PartsWithName.vue';
import { mount, settle } from './render';
import { waitFor } from './waitFor';

const NAMES = ['aria-label', 'aria-labelledby'] as const;
const DESCRIPTIONS = ['aria-labelledby', 'aria-describedby'] as const;

/** Mounts `part`, and gives functions that read `attributes`: now, and with attributes of the developer. */
async function mountPart(part: string, attributes: readonly string[]) {
  const given = reactive<Record<string, unknown>>({});
  mount(PartsWithName, { part, given });
  // The face of the clock gives its ARIA attributes to its range input.
  const selector = part === 'TimeClock.Face' ? '[data-named] input' : '[data-named]';
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull());
  await settle();
  const element = document.querySelector(selector)!;
  const read = () => attributes.map((name) => element.getAttribute(name));
  async function readWith(attrs: Record<string, unknown>) {
    Object.assign(given, attrs);
    await nextTick();
    const values = read();
    for (const name of Object.keys(attrs)) delete given[name];
    return values;
  }
  return { read, readWith };
}

test.each([
  'Accordion.Panel',
  'Calendar.Root',
  'Calendar.PreviousButton',
  'Calendar.NextButton',
  'Calendar.MonthSelect',
  'Calendar.YearSelect',
  'Calendar.MonthGrid',
  'Calendar.MonthCell',
  'Calendar.YearGrid',
  'Calendar.Grid',
  'Calendar.WeekNumberHeader',
  'Calendar.DayButton',
  'Combobox.Group',
  'DateField.Segment',
  'Dialog.Popup',
  'Drawer.Popup',
  'Fieldset.Root',
  'Menu.Popup',
  'Menu.List',
  'Menu.Group',
  'Menu.RadioGroup',
  'Meter.Root',
  'NavigationMenu.Popup',
  'Popover.Popup',
  'Progress.Root',
  'Select.Group',
  'Tabs.Panel',
  'TimeClock.ViewTrigger',
  'TimeClock.Face',
  'TimePicker.Column',
])(
  'VUE-261: %s keeps its own name with a blank or an undefined one of the developer; a real one replaces it, and null removes it',
  async (part) => {
    const { read, readWith } = await mountPart(part, NAMES);
    const own = read();
    expect(own).not.toEqual([null, null]);
    for (const name of NAMES) {
      for (const value of ['', ' ', undefined]) {
        expect.soft(await readWith({ [name]: value }), `${name}: ${value}`).toEqual(own);
      }
    }
    expect.soft(await readWith({ 'aria-label': 'Given' })).toEqual(['Given', null]);
    expect.soft(await readWith({ 'aria-labelledby': 'given' })).toEqual([null, 'given']);
    expect.soft(await readWith({ 'aria-label': null })).toEqual([null, own[1]]);
    expect.soft(await readWith({ 'aria-labelledby': null })).toEqual([own[0], null]);
  },
);

// The description of a toast with no title is its name, so the toast has no other description.
test.each(['Dialog.Popup', 'Drawer.Popup', 'Popover.Popup', 'Toast.Root', 'Toast.Root, no title'])(
  'VUE-261: %s keeps its own description with a blank or an undefined one of the developer; a real one replaces it, and null removes it',
  async (part) => {
    const { read, readWith } = await mountPart(part, DESCRIPTIONS);
    const [name, description] = read();
    expect(name).not.toBeNull();
    if (part === 'Toast.Root, no title') expect(description).toBeNull();
    else expect(description).not.toBeNull();
    for (const value of ['', ' ', undefined]) {
      expect
        .soft(await readWith({ 'aria-describedby': value }), String(value))
        .toEqual([name, description]);
    }
    expect.soft(await readWith({ 'aria-describedby': 'given' })).toEqual([name, 'given']);
    expect.soft(await readWith({ 'aria-describedby': null })).toEqual([name, null]);
  },
);
