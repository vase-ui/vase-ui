import SelectGivenAttributes from '../../test/fixtures/SelectGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, options] of [
  ['Label', {}],
  ['Trigger', { tag: 'button', acts: {} }],
  ['Value', { tag: 'span' }],
  ['Icon', { tag: 'span' }],
] as const) {
  testGivenAttributes(`Select.${name}`, 'SelectGivenAttributes', SelectGivenAttributes, options);
}
for (const [name, options] of [
  ['Backdrop', {}],
  // In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
  ['Positioner', { notGiven: ['style'] }],
  ['Popup', {}],
  ['Arrow', {}],
  ['ScrollUpArrow', {}],
  ['ScrollDownArrow', {}],
  ['List', {}],
  ['Group', {}],
  ['GroupLabel', {}],
  ['Item', { acts: { pressedByEnter: true } }],
  ['ItemText', {}],
  ['Separator', {}],
] as const) {
  testGivenAttributes(`Select.${name}`, 'SelectGivenAttributes', SelectGivenAttributes, {
    ...options,
    popupTakesFocus: true,
  });
}
