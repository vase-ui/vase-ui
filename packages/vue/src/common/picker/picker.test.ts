import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import PickerInPicker from '../../../test/fixtures/PickerInPicker.vue';
import PickerPartAlone from '../../../test/fixtures/PickerPartAlone.vue';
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

test.each(
  ['DatePicker', 'DateRangePicker', 'TimePicker'].flatMap((family) =>
    ['Positioner', 'Popup'].map((part) => ({ family, part })),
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
