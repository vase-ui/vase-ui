import { expect, test } from 'vitest';
import PartsWithText from './fixtures/PartsWithText.vue';
import { mount, renderOnServer } from './render';

const PARTS = [
  'Calendar.ViewTrigger',
  'Calendar.Caption',
  'Calendar.Weekday',
  'Calendar.WeekNumber',
  'Calendar.DayButton',
  'Calendar.MonthCell',
  'Calendar.YearCell',
  'Meter.Value',
  'Progress.Value',
  'Slider.Value',
  'TimeClock.ViewTrigger',
  'TimeClock.DayPeriod',
  'TimeClock.Number',
  'TimePicker.Item',
  'TimePicker.ColumnItem',
];

/** The text and the attributes of each part in `root`. */
function readParts(root: Element) {
  return PARTS.map((part) => {
    const element = root.querySelector(`[data-testid="${part}"]`);
    if (!element) throw new Error(`No element has the test id of ${part}.`);
    const attributes = [...element.attributes].map(({ name, value }) => `${name}="${value}"`);
    return { part, text: element.textContent, attributes: attributes.sort() };
  });
}

test.for([
  ['in the browser', (slotted: boolean) => mount(PartsWithText, { slotted }).root],
  ['on a server', (slotted: boolean) => renderOnServer('PartsWithText', { slotted })],
] as const)(
  'a part has the same attributes with its own text and with a default slot, %s',
  async ([, render]) => {
    const withSlot = readParts(await render(true));
    const withText = readParts(await render(false));
    for (const [index, { part, text, attributes }] of withText.entries()) {
      expect(withSlot[index]!.text, part).toBe('Text');
      expect(text, part).not.toBe('Text');
      expect(attributes, part).toEqual(withSlot[index]!.attributes);
    }
  },
);
