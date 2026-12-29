import TabsGivenAttributes from '../../test/fixtures/TabsGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [part, tag] of [
  ['Tabs.Root', 'div'],
  ['Tabs.List', 'div'],
  ['Tabs.Indicator', 'span'],
  ['Tabs.Panel', 'div'],
] as const) {
  testGivenAttributes(part, 'TabsGivenAttributes', TabsGivenAttributes, { tag });
}
testGivenAttributes('Tabs.Tab', 'TabsGivenAttributes', TabsGivenAttributes, {
  tag: 'button',
  acts: {},
});
