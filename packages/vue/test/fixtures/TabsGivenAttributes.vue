<script setup lang="ts">
import { Tabs } from '../../src/tabs';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// Two tabs with an indicator and their panels, for `testGivenAttributes`. The tab of the test is not
// active, and the panel of the test is.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape
    :is="Tabs.Root"
    v-bind="shapeOf(props, 'Tabs.Root', { defaultValue: 'a', onValueChange: onAct })"
  >
    <PartInShape :is="Tabs.List" v-bind="shapeOf(props, 'Tabs.List')">
      <Tabs.Tab value="a">Active</Tabs.Tab>
      <PartInShape :is="Tabs.Tab" v-bind="shapeOf(props, 'Tabs.Tab', { value: 'b' })" />
      <PartInShape :is="Tabs.Indicator" v-bind="shapeOf(props, 'Tabs.Indicator')" />
    </PartInShape>
    <PartInShape :is="Tabs.Panel" v-bind="shapeOf(props, 'Tabs.Panel', { value: 'a' })" />
    <Tabs.Panel value="b" keep-mounted />
  </PartInShape>
</template>
