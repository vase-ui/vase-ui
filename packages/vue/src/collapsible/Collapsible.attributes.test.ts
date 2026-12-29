import CollapsibleGivenAttributes from '../../test/fixtures/CollapsibleGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

testGivenAttributes('Collapsible.Root', 'CollapsibleGivenAttributes', CollapsibleGivenAttributes);
testGivenAttributes(
  'Collapsible.Trigger',
  'CollapsibleGivenAttributes',
  CollapsibleGivenAttributes,
  {
    tag: 'button',
  },
);
testGivenAttributes('Collapsible.Panel', 'CollapsibleGivenAttributes', CollapsibleGivenAttributes, {
  notGiven: ['style'],
});
