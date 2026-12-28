import DrawerGivenAttributes from '../../test/fixtures/DrawerGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Drawer.IndentBackground', 'div'],
  ['Drawer.Indent', 'div'],
  ['Drawer.SwipeArea', 'div'],
  ['Drawer.Trigger', 'button'],
  ['Drawer.Backdrop', 'div'],
  ['Drawer.Viewport', 'div'],
  ['Drawer.Popup', 'div'],
  ['Drawer.Content', 'div'],
] as const) {
  testGivenAttributes(part, 'DrawerGivenAttributes', DrawerGivenAttributes, { tag });
}
