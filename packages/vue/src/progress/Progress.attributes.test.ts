import ProgressGivenAttributes from '../../test/fixtures/ProgressGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, tag] of [
  ['Root', 'div'],
  ['Label', 'span'],
  ['Value', 'span'],
  ['Track', 'div'],
  ['Indicator', 'div'],
] as const) {
  testGivenAttributes(`Progress.${name}`, 'ProgressGivenAttributes', ProgressGivenAttributes, {
    tag,
  });
}
