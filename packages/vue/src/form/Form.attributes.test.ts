import FormGivenAttributes from '../../test/fixtures/FormGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Form', 'FormGivenAttributes', FormGivenAttributes, {
  tag: 'form',
  noAs: true,
  notGiven: ['novalidate'],
});
