import FieldsetGivenAttributes from '../../test/fixtures/FieldsetGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Fieldset.Root', 'FieldsetGivenAttributes', FieldsetGivenAttributes, {
  tag: 'fieldset',
  noAs: true,
});
testGivenAttributes('Fieldset.Legend', 'FieldsetGivenAttributes', FieldsetGivenAttributes);
