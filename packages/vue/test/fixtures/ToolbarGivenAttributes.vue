<script setup lang="ts">
import { Toolbar } from '../../src/toolbar';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Toolbar with a button in a group and a link, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Toolbar.Root" v-bind="shapeOf(props, 'Toolbar.Root')">
    <PartInShape :is="Toolbar.Group" v-bind="shapeOf(props, 'Toolbar.Group')">
      <PartInShape :is="Toolbar.Button" v-bind="shapeOf(props, 'Toolbar.Button')" />
    </PartInShape>
    <PartInShape :is="Toolbar.Link" v-bind="shapeOf(props, 'Toolbar.Link', { href: '#' })" />
  </PartInShape>
</template>
