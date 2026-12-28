<script setup lang="ts">
import { Accordion } from '../../src/accordion';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An Accordion with one open item, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape
    :is="Accordion.Root"
    v-bind="shapeOf(props, 'Accordion.Root', { defaultValue: ['a'], onValueChange: onAct })"
  >
    <PartInShape :is="Accordion.Item" v-bind="shapeOf(props, 'Accordion.Item', { value: 'a' })">
      <PartInShape :is="Accordion.Header" v-bind="shapeOf(props, 'Accordion.Header')">
        <PartInShape :is="Accordion.Trigger" v-bind="shapeOf(props, 'Accordion.Trigger')" />
      </PartInShape>
      <PartInShape :is="Accordion.Panel" v-bind="shapeOf(props, 'Accordion.Panel')" />
    </PartInShape>
  </PartInShape>
</template>
