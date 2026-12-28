import NumberFieldGivenAttributes from '../../test/fixtures/NumberFieldGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, options] of [
  ['Root', {}],
  ['Group', {}],
  ['ScrubArea', { tag: 'span' }],
  ['Input', { tag: 'input', noAs: true, notGiven: ['type'] }],
  ['Increment', { tag: 'button', acts: {} }],
  ['Decrement', { tag: 'button' }],
] as const) {
  testGivenAttributes(
    `NumberField.${name}`,
    'NumberFieldGivenAttributes',
    NumberFieldGivenAttributes,
    options,
  );
}
