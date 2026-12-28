import NumberFieldGivenAttributes from '../../test/fixtures/NumberFieldGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, options] of [
  ['Root', {}],
  ['Group', {}],
  ['ScrubArea', { tag: 'span' }],
  ['Input', { tag: 'input', noAs: true, notGiven: ['type'] }],
  ['Increment', { tag: 'button', notGiven: ['type'], acts: {} }],
  ['Decrement', { tag: 'button', notGiven: ['type'] }],
] as const) {
  testGivenAttributes(
    `NumberField.${name}`,
    'NumberFieldGivenAttributes',
    NumberFieldGivenAttributes,
    options,
  );
}
