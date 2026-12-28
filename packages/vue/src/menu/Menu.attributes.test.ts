import MenuGivenAttributes from '../../test/fixtures/MenuGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Item', 'CheckboxItem', 'RadioItem', 'SubmenuTrigger']) {
  testGivenAttributes(`Menu.${part}`, 'MenuGivenAttributes', MenuGivenAttributes, {
    pressedByEnter: true,
    popupTakesFocus: true,
  });
}
testGivenAttributes('Menu.LinkItem', 'MenuGivenAttributes', MenuGivenAttributes, {
  tag: 'a',
  neverDisabled: true,
  popupTakesFocus: true,
});
