import ToolbarGivenAttributes from '../../test/fixtures/ToolbarGivenAttributes.vue';
import { testGivenAttributes } from '../../test/givenAttributes';

for (const [name, options] of [
  ['Root', {}],
  ['Group', {}],
  ['Button', { tag: 'button' }],
  ['Link', { tag: 'a' }],
] as const) {
  testGivenAttributes(`Toolbar.${name}`, 'ToolbarGivenAttributes', ToolbarGivenAttributes, options);
}
