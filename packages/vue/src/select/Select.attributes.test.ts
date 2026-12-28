import SelectGivenAttributes from '../../test/fixtures/SelectGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Select.Item', 'SelectGivenAttributes', SelectGivenAttributes, {
  pressedByEnter: true,
  popupTakesFocus: true,
});
