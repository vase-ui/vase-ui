import ToastGivenAttributes from '../../test/fixtures/ToastGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Toast.Viewport', 'div'],
  ['Toast.Root', 'div'],
  ['Toast.Arrow', 'div'],
  ['Toast.Content', 'div'],
  ['Toast.Title', 'h2'],
  ['Toast.Description', 'p'],
  ['Toast.Action', 'button'],
] as const) {
  testGivenAttributes(part, 'ToastGivenAttributes', ToastGivenAttributes, { tag });
}
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes('Toast.Positioner', 'ToastGivenAttributes', ToastGivenAttributes, {
  notGiven: ['style'],
});
testGivenAttributes('Toast.Close', 'ToastGivenAttributes', ToastGivenAttributes, {
  tag: 'button',
  acts: {},
});
