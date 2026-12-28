import ToggleGivenAttributes from '../../test/fixtures/ToggleGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Toggle', 'ToggleGivenAttributes', ToggleGivenAttributes, {
  tag: 'button',
  notGiven: ['type'],
  acts: {},
});
