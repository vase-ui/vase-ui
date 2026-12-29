import AccordionGivenAttributes from '../../test/fixtures/AccordionGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Accordion.Root', 'div'],
  ['Accordion.Item', 'div'],
  ['Accordion.Header', 'h3'],
  ['Accordion.Panel', 'div'],
] as const) {
  testGivenAttributes(part, 'AccordionGivenAttributes', AccordionGivenAttributes, { tag });
}
testGivenAttributes('Accordion.Trigger', 'AccordionGivenAttributes', AccordionGivenAttributes, {
  tag: 'button',
  acts: {},
});
