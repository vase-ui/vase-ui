import PreviewCardGivenAttributes from '../../test/fixtures/PreviewCardGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['PreviewCard.Trigger', 'a'],
  ['PreviewCard.Backdrop', 'div'],
  ['PreviewCard.Popup', 'div'],
  ['PreviewCard.Arrow', 'div'],
  ['PreviewCard.Viewport', 'div'],
] as const) {
  testGivenAttributes(part, 'PreviewCardGivenAttributes', PreviewCardGivenAttributes, {
    tag,
    popupTakesFocus: true,
  });
}
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes(
  'PreviewCard.Positioner',
  'PreviewCardGivenAttributes',
  PreviewCardGivenAttributes,
  {
    notGiven: ['style'],
    popupTakesFocus: true,
  },
);
