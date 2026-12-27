import { expect, test } from 'vitest';
import { nextTick, reactive } from 'vue';
import PartsWithName from './fixtures/PartsWithName.vue';
import { mount, settle } from './render';
import { waitFor } from './waitFor';

const NAMES = ['aria-label', 'aria-labelledby'] as const;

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
    const given = reactive<Record<string, unknown>>({});
    mount(PartsWithName, { part, given });
    // The face of the clock gives its ARIA attributes to its range input.
    const selector = part === 'TimeClock.Face' ? '[data-named] input' : '[data-named]';
    await waitFor(() => expect(document.querySelector(selector)).not.toBeNull());
    await settle();
    const element = document.querySelector(selector)!;
    const read = () => NAMES.map((name) => element.getAttribute(name));
    async function readWith(attrs: Record<string, unknown>) {
      Object.assign(given, attrs);
      await nextTick();
      const names = read();
      for (const name of Object.keys(attrs)) delete given[name];
      return names;
    }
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
