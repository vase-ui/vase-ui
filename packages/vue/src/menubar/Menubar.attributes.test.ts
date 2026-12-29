import MenubarGivenAttributes from '../../test/fixtures/MenubarGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Menubar', 'MenubarGivenAttributes', MenubarGivenAttributes);
testGivenAttributes('Menu.Trigger', 'MenubarGivenAttributes', MenubarGivenAttributes, {
  tag: 'button',
  acts: {},
});
