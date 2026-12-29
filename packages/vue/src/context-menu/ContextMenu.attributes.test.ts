import ContextMenuGivenAttributes from '../../test/fixtures/ContextMenuGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes(
  'ContextMenu.Trigger',
  'ContextMenuGivenAttributes',
  ContextMenuGivenAttributes,
  { popupTakesFocus: true },
);
// In Vapor mode, the style of the tag of `as` comes back with its variables in another order.
testGivenAttributes(
  'ContextMenu.Positioner',
  'ContextMenuGivenAttributes',
  ContextMenuGivenAttributes,
  { notGiven: ['style'], popupTakesFocus: true },
);
