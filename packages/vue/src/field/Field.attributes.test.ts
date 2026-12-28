import FieldGivenAttributes from '../../test/fixtures/FieldGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, options] of [
  ['Field.Root', {}],
  ['Field.Item', {}],
  ['Field.Label', { tag: 'label', noAs: true }],
  ['Field.Description', { tag: 'p' }],
  ['Field.Error', {}],
  // The ids of `aria-describedby` join those of the field.
  ['Input', { tag: 'input', noAs: true, notGiven: ['aria-describedby'] }],
] as const) {
  testGivenAttributes(part, 'FieldGivenAttributes', FieldGivenAttributes, options);
}
