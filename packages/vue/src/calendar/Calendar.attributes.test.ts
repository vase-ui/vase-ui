import CalendarGivenAttributes from '../../test/fixtures/CalendarGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [tag, names] of [
  [
    'div',
    ['Root', 'Months', 'Month', 'Caption', 'MonthGrid', 'MonthGridRow', 'YearGrid', 'Footer'],
  ],
  ['table', ['Grid']],
  ['thead', ['GridHeader']],
  ['tbody', ['GridBody']],
  ['tr', ['GridHeaderRow', 'Week']],
  ['th', ['Weekday', 'WeekNumberHeader', 'WeekNumber']],
  ['td', ['Day']],
  ['button', ['PreviousButton', 'ViewTrigger', 'MonthCell', 'YearCell']],
] as const) {
  for (const name of names) {
    testGivenAttributes(`Calendar.${name}`, 'CalendarGivenAttributes', CalendarGivenAttributes, {
      tag,
    });
  }
}
for (const name of ['MonthSelect', 'YearSelect']) {
  testGivenAttributes(`Calendar.${name}`, 'CalendarGivenAttributes', CalendarGivenAttributes, {
    tag: 'select',
    noAs: true,
  });
}
// An `undefined` name counts as not given.
testGivenAttributes('Calendar.DayButton', 'CalendarGivenAttributes', CalendarGivenAttributes, {
  tag: 'button',
  notGiven: ['aria-label'],
  acts: { neverDisabled: true },
});
testGivenAttributes('Calendar.NextButton', 'CalendarGivenAttributes', CalendarGivenAttributes, {
  tag: 'button',
  notGiven: ['aria-label'],
  acts: {},
});
testGivenAttributes('RangeCalendar.Root', 'CalendarGivenAttributes', CalendarGivenAttributes);
