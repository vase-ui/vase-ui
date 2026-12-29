import TimePickerGivenAttributes from '../../test/fixtures/TimePickerGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const name of ['List', 'Column']) {
  testGivenAttributes(`TimePicker.${name}`, 'TimePickerGivenAttributes', TimePickerGivenAttributes);
}
testGivenAttributes(
  'TimePicker.ColumnItem',
  'TimePickerGivenAttributes',
  TimePickerGivenAttributes,
  { tag: 'button' },
);
testGivenAttributes('TimePicker.Item', 'TimePickerGivenAttributes', TimePickerGivenAttributes, {
  tag: 'button',
  acts: {},
});
