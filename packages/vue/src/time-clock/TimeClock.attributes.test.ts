import TimeClockGivenAttributes from '../../test/fixtures/TimeClockGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, tag] of [
  ['Root', 'div'],
  ['ViewTrigger', 'button'],
  ['DayPeriod', 'button'],
  ['Hand', 'div'],
  ['Number', 'span'],
] as const) {
  testGivenAttributes(`TimeClock.${name}`, 'TimeClockGivenAttributes', TimeClockGivenAttributes, {
    tag,
  });
}
