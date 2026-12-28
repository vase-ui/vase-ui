import OTPFieldGivenAttributes from '../../test/fixtures/OTPFieldGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('OTPField.Root', 'OTPFieldGivenAttributes', OTPFieldGivenAttributes);
testGivenAttributes('OTPField.Input', 'OTPFieldGivenAttributes', OTPFieldGivenAttributes, {
  tag: 'input',
  noAs: true,
  notGiven: ['type'],
});
