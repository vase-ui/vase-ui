import MenuFilterGivenAttributes from '../../test/fixtures/MenuFilterGivenAttributes.vue';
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
testGivenAttributes('Menu.Trigger', 'MenuGivenAttributes', MenuGivenAttributes, {
  tag: 'button',
  acts: {},
});
for (const part of [
  'Backdrop',
  'Popup',
  'Arrow',
  'Viewport',
  'Group',
  'GroupLabel',
  'RadioGroup',
]) {
  testGivenAttributes(`Menu.${part}`, 'MenuGivenAttributes', MenuGivenAttributes, {
    popupTakesFocus: true,
  });
}
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes('Menu.Positioner', 'MenuGivenAttributes', MenuGivenAttributes, {
  notGiven: ['style'],
  popupTakesFocus: true,
});

for (const part of ['List', 'Empty']) {
  testGivenAttributes(`Menu.${part}`, 'MenuFilterGivenAttributes', MenuFilterGivenAttributes, {
    popupTakesFocus: true,
  });
}
testGivenAttributes('Menu.Clear', 'MenuFilterGivenAttributes', MenuFilterGivenAttributes, {
  tag: 'button',
  popupTakesFocus: true,
});
testGivenAttributes('Menu.Input', 'MenuFilterGivenAttributes', MenuFilterGivenAttributes, {
  tag: 'input',
  noAs: true,
  notGiven: ['type'],
  popupTakesFocus: true,
});
