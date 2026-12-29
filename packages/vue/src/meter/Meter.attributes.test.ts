import MeterGivenAttributes from '../../test/fixtures/MeterGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, tag] of [
  ['Root', 'div'],
  ['Label', 'span'],
  ['Value', 'span'],
  ['Indicator', 'div'],
] as const) {
  testGivenAttributes(`Meter.${name}`, 'MeterGivenAttributes', MeterGivenAttributes, { tag });
}
