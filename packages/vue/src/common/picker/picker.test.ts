import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { nextTick, reactive } from 'vue';
import PickerInPicker from '../../../test/fixtures/PickerInPicker.vue';
import PickerPartAlone from '../../../test/fixtures/PickerPartAlone.vue';
import PickersInLocaleProviders from '../../../test/fixtures/PickersInLocaleProviders.vue';
import { mount, mountError } from '../../../test/render';
import { takeReportedMessages } from '../../../test/reportedMessages';
import { waitFor } from '../../../test/waitFor';

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

test('the parts of a picker in the popup of another picker take the inner picker', async () => {
  mount(PickerInPicker, {
    day: Temporal.PlainDate.from('2026-11-18'),
    time: Temporal.PlainTime.from('15:00'),
  });
  await userEvent.click(page.getByTestId('date-trigger'));
  await waitFor(() => expect(byTestId('time-trigger')).not.toBe(null));
  const dateText = byTestId('date-trigger')!.textContent;
  expect(dateText).toMatch('2026');
  expect(byTestId('time-trigger')).toHaveTextContent('3:00');

  await userEvent.click(page.getByTestId('time-trigger'));
  await waitFor(() => expect(document.activeElement).toHaveAttribute('role', 'option'));
  expect(byTestId('time-popup')).toContainElement(document.activeElement as HTMLElement);
  // The width of the field of the inner picker.
  await waitFor(() =>
    expect(byTestId('time-positioner')!.style.getPropertyValue('--anchor-width')).toBe('210px'),
  );

  await userEvent.keyboard('{ArrowDown}{Enter}');
  await waitFor(() => expect(byTestId('time-popup')).toBe(null));
  expect(byTestId('time-trigger')).toHaveTextContent('3:30');
  expect(byTestId('date-popup')).not.toBe(null);
  expect(byTestId('date-trigger')!.textContent).toBe(dateText);
});

test('the text of a trigger has the locale of the LocaleProvider around its root', async () => {
  const locales = reactive({ root: 'de-DE', trigger: 'fr-FR' });
  mount(PickersInLocaleProviders, { locales });
  const texts = (locale: string) => {
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' });
    const time = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
    });
    return [
      date.format(Date.UTC(2026, 10, 18)),
      date.formatRange(Date.UTC(2026, 10, 18), Date.UTC(2026, 10, 20)),
      time.format(Date.UTC(2026, 10, 18, 15, 4)),
    ];
  };
  const shown = () => ['date', 'range', 'time'].map((id) => byTestId(id)!.textContent);
  expect(shown()).toEqual(texts('de-DE'));
  locales.root = 'en-US';
  await nextTick();
  expect(shown()).toEqual(texts('en-US'));
});

test.each(
  ['DatePicker', 'DateRangePicker', 'TimePicker'].flatMap((family) =>
    ['Trigger', 'Positioner', 'Popup'].map((part) => ({ family, part })),
  ),
)(
  '$part of $family outside a picker root throws an error that names the three roots',
  ({ family, part }) => {
    expect(String(mountError(PickerPartAlone, { family, part }))).toMatch(
      `<DatePicker.${part}>, <DateRangePicker.${part}> or <TimePicker.${part}> must be inside <DatePicker.Root>, <DateRangePicker.Root> or <TimePicker.Root>`,
    );
    takeReportedMessages();
  },
);
