import ComboboxGivenAttributes from '../../test/fixtures/ComboboxGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, options] of [
  ['Label', {}],
  ['InputGroup', {}],
  ['Chips', {}],
  // A chip takes the focus and acts on keys.
  ['Chip', { acts: { noClick: true, neverDisabled: true } }],
  ['ChipRemove', { tag: 'button', acts: {} }],
  ['Input', { tag: 'input', noAs: true, acts: { noClick: true, neverDisabled: true } }],
  ['Clear', { tag: 'button' }],
  ['Trigger', { tag: 'button', acts: {} }],
  ['Icon', { tag: 'span' }],
] as const) {
  testGivenAttributes(
    `Combobox.${name}`,
    'ComboboxGivenAttributes',
    ComboboxGivenAttributes,
    options,
  );
}
for (const [name, options] of [
  ['Backdrop', {}],
  // In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
  ['Positioner', { notGiven: ['style'] }],
  ['Popup', {}],
  ['Arrow', {}],
  ['Status', {}],
  ['Empty', {}],
  ['List', {}],
  ['Row', {}],
  ['Group', {}],
  ['GroupLabel', {}],
  ['Item', { acts: {} }],
  ['Separator', {}],
] as const) {
  testGivenAttributes(`Combobox.${name}`, 'ComboboxGivenAttributes', ComboboxGivenAttributes, {
    ...options,
    popupTakesFocus: true,
  });
}
