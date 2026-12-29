import DialogGivenAttributes from '../../test/fixtures/DialogGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Dialog.Trigger', 'button'],
  ['AlertDialog.Trigger', 'button'],
  ['Dialog.Backdrop', 'div'],
  ['Dialog.Viewport', 'div'],
  ['Dialog.Popup', 'div'],
  ['Dialog.Title', 'h2'],
  ['Dialog.Description', 'p'],
] as const) {
  testGivenAttributes(part, 'DialogGivenAttributes', DialogGivenAttributes, { tag });
}
testGivenAttributes('Dialog.Close', 'DialogGivenAttributes', DialogGivenAttributes, {
  tag: 'button',
  acts: {},
});
