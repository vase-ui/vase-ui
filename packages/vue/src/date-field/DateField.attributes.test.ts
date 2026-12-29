import DateFieldGivenAttributes from '../../test/fixtures/DateFieldGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, tag] of [
  ['Input', 'div'],
  ['Literal', 'span'],
  ['Clear', 'button'],
] as const) {
  testGivenAttributes(`DateField.${name}`, 'DateFieldGivenAttributes', DateFieldGivenAttributes, {
    tag,
  });
}
