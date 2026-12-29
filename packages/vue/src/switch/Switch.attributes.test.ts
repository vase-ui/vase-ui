import SwitchGivenAttributes from '../../test/fixtures/SwitchGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Switch', 'SwitchGivenAttributes', SwitchGivenAttributes, {
  tag: 'input',
  noAs: true,
  notGiven: ['type'],
});
