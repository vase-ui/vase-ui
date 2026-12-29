<script setup lang="ts">
import { Collapsible } from '../../src/collapsible';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An open Collapsible, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape
    :is="Collapsible.Root"
    v-bind="shapeOf(props, 'Collapsible.Root', { defaultOpen: true })"
  >
    <PartInShape :is="Collapsible.Trigger" v-bind="shapeOf(props, 'Collapsible.Trigger')" />
    <PartInShape :is="Collapsible.Panel" v-bind="shapeOf(props, 'Collapsible.Panel')" />
  </PartInShape>
</template>
