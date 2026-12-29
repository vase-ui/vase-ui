import TooltipGivenAttributes from '../../test/fixtures/TooltipGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Tooltip.Popup', 'div'],
  ['Tooltip.Arrow', 'div'],
  ['Tooltip.Viewport', 'div'],
] as const) {
  testGivenAttributes(part, 'TooltipGivenAttributes', TooltipGivenAttributes, {
    tag,
    popupTakesFocus: true,
  });
}
testGivenAttributes('Tooltip.Trigger', 'TooltipGivenAttributes', TooltipGivenAttributes, {
  tag: 'button',
  acts: { neverDisabled: true },
});
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes('Tooltip.Positioner', 'TooltipGivenAttributes', TooltipGivenAttributes, {
  notGiven: ['style'],
  popupTakesFocus: true,
});
