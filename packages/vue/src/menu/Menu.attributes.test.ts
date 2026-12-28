import MenuGivenAttributes from '../../test/fixtures/MenuGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const part of ['Item', 'CheckboxItem', 'RadioItem', 'SubmenuTrigger']) {
  testGivenAttributes(`Menu.${part}`, 'MenuGivenAttributes', MenuGivenAttributes, {
    popupTakesFocus: true,
    acts: { pressedByEnter: true },
  });
}
testGivenAttributes('Menu.LinkItem', 'MenuGivenAttributes', MenuGivenAttributes, {
  tag: 'a',
  popupTakesFocus: true,
  acts: { neverDisabled: true },
});
