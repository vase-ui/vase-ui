import PopoverGivenAttributes from '../../test/fixtures/PopoverGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Popover.Backdrop', 'div'],
  ['Popover.Popup', 'div'],
  ['Popover.Arrow', 'div'],
  ['Popover.Title', 'h2'],
  ['Popover.Description', 'p'],
  ['Popover.Viewport', 'div'],
  ['Popover.Close', 'button'],
] as const) {
  testGivenAttributes(part, 'PopoverGivenAttributes', PopoverGivenAttributes, {
    tag,
    popupTakesFocus: true,
  });
}
testGivenAttributes('Popover.Trigger', 'PopoverGivenAttributes', PopoverGivenAttributes, {
  tag: 'button',
  acts: {},
});
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes('Popover.Positioner', 'PopoverGivenAttributes', PopoverGivenAttributes, {
  notGiven: ['style'],
  popupTakesFocus: true,
});
