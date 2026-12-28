<script setup lang="ts">
import { Resizable } from '../../src/resizable';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// Two panels with a handle, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Resizable.Root" v-bind="shapeOf(props, 'Resizable.Root')">
    <PartInShape
      :is="Resizable.Panel"
      v-bind="shapeOf(props, 'Resizable.Panel', { id: 'first' })"
    />
    <PartInShape
      :is="Resizable.Handle"
      v-bind="shapeOf(props, 'Resizable.Handle', { 'aria-label': 'Resize' })"
    />
    <Resizable.Panel id="last">Last</Resizable.Panel>
  </PartInShape>
</template>
