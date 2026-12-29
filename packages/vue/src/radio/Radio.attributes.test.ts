import RadioGivenAttributes from '../../test/fixtures/RadioGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Radio', 'RadioGivenAttributes', RadioGivenAttributes, {
  tag: 'input',
  noAs: true,
  notGiven: ['type', 'value'],
});
