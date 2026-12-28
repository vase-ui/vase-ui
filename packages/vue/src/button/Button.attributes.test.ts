import ButtonGivenAttributes from '../../test/fixtures/ButtonGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Button', 'ButtonGivenAttributes', ButtonGivenAttributes, {
  tag: 'button',
  notGiven: ['type'],
});
