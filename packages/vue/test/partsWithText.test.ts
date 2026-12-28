import { expect, test } from 'vitest';
import PartsWithText from './fixtures/PartsWithText.vue';
import { byTestId } from './page';
import { mount } from './render';

test.for([
  'Calendar.ViewTrigger',
  'Calendar.Caption',
  'Calendar.Weekday',
  'TimeClock.ViewTrigger',
  'TimeClock.DayPeriod',
  'TimeClock.Number',
  'TimePicker.Item',
  'TimePicker.ColumnItem',
])('%s has the same attributes with its own text and with a default slot', (part) => {
  const read = (slotted: boolean) => {
    const { unmount } = mount(PartsWithText, { slotted });
    const element = byTestId(part)!;
    const text = element.textContent;
    const attributes = [...element.attributes].map(({ name, value }) => `${name}="${value}"`);
    unmount();
    return { text, attributes: attributes.sort() };
  };
  const withSlot = read(true);
  const withText = read(false);
  expect(withSlot.text).toBe('Text');
  expect(withText.text).not.toBe('Text');
  expect(withText.attributes).toEqual(withSlot.attributes);
});
