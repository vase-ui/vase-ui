import SliderGivenAttributes from '../../test/fixtures/SliderGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const name of ['Root', 'Control', 'Track', 'Indicator', 'Thumb']) {
  testGivenAttributes(`Slider.${name}`, 'SliderGivenAttributes', SliderGivenAttributes);
}
for (const [name, tag] of [
  ['Label', 'label'],
  ['Value', 'output'],
] as const) {
  testGivenAttributes(`Slider.${name}`, 'SliderGivenAttributes', SliderGivenAttributes, {
    tag,
    noAs: true,
  });
}
