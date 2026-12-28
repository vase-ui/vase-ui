import CheckboxGivenAttributes from '../../test/fixtures/CheckboxGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Checkbox', 'CheckboxGivenAttributes', CheckboxGivenAttributes, {
  tag: 'input',
  noAs: true,
  notGiven: ['type', 'value'],
});
