import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classNamesOfVue } from './demoClasses.ts';

const VUE_CASES: { name: string; file: string; text: string; expected: string[] }[] = [
  {
    name: 'a class attribute, with each name one time',
    file: 'index.vue',
    text: '<template><Switch.Root class="grid  gap-2\n    p-1" title="no"><label class="a p-1" /></Switch.Root></template>',
    expected: ['grid', 'gap-2', 'p-1', 'a'],
  },
  {
    name: 'an array in :class, with a constant, a string and a condition',
    file: 'index.vue',
    text: [
      '<script setup lang="ts">',
      "const itemClass = 'flex h-8';",
      '</script>',
      '<template>',
      "  <span :class=\"[itemClass, 'border-r-0', wide ? 'col-span-2' : '', 'mt-1']\" />",
      '</template>',
    ].join('\n'),
    expected: ['flex', 'h-8', 'border-r-0', 'col-span-2', 'mt-1'],
  },
  {
    name: 'a template literal in :class, and the name of a key of an object that is a string',
    file: 'index.vue',
    text: "<template><span :class=\"[`w-full ${wide ? 'col-span-2' : ''} mt-1`, { 'rotate-180': open }]\" /></template>",
    expected: ['w-full', 'col-span-2', 'mt-1', 'rotate-180'],
  },
  {
    name: 'a component in a slot',
    file: 'index.vue',
    text: '<template><Root><template #item><Item class="a b" /></template></Root></template>',
    expected: ['a', 'b'],
  },
  {
    name: 'a class constant of each script block',
    file: 'index.vue',
    text: [
      '<script lang="ts">',
      "const baseClass = 'a';",
      '</script>',
      '<script setup lang="ts">',
      'const itemClassName = `${baseClass} b`;',
      "const stateClasses = ['c d'];",
      "const sizes = { small: 'no' };",
      '</script>',
      '<template><div title="no" :style="{ display: \'block\' }" /></template>',
    ].join('\n'),
    expected: ['a', 'b', 'c', 'd'],
  },
  {
    name: 'a class constant of a .ts file',
    file: 'classes.ts',
    text: "export const rowClass = 'border ' + 'border-neutral-950';",
    expected: ['border', 'border-neutral-950'],
  },
  {
    name: 'the class key of an object in an h() call',
    file: 'index.vue',
    text: [
      '<script setup lang="ts">',
      "const Icon = () => h('svg', { class: 'a' }, slots);",
      '</script>',
      '<template><div /></template>',
    ].join('\n'),
    expected: ['a'],
  },
  {
    name: 'the class key of an object that a call gives to another call',
    file: 'Clear.ts',
    text: "export const Clear = (_, { attrs, slots }) =>\n  h(Combobox.Clear, mergeProps({ class: 'a' }, attrs), slots);",
    expected: ['a'],
  },
  {
    name: 'a string that is no class: another attribute and another constant',
    file: 'index.vue',
    text: [
      '<script setup lang="ts">',
      "const sizes = { small: 'no' };",
      '</script>',
      '<template><div title="no" :style="{ display: \'block\' }" /></template>',
    ].join('\n'),
    expected: [],
  },
];

for (const { name, file, text, expected } of VUE_CASES) {
  test(`the reader of Vue files gives the class names of ${name}`, () => {
    assert.deepEqual(classNamesOfVue({ name: file, text }), new Set(expected));
  });
}
