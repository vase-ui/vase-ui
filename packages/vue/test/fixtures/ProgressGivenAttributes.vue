<script setup lang="ts">
import { Progress } from '../../src/progress';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Progress with a label, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Progress.Root" v-bind="shapeOf(props, 'Progress.Root', { value: 30 })">
    <PartInShape :is="Progress.Label" v-bind="shapeOf(props, 'Progress.Label')" />
    <PartInShape :is="Progress.Value" v-bind="shapeOf(props, 'Progress.Value')" />
    <PartInShape :is="Progress.Track" v-bind="shapeOf(props, 'Progress.Track')">
      <PartInShape :is="Progress.Indicator" v-bind="shapeOf(props, 'Progress.Indicator')" />
    </PartInShape>
  </PartInShape>
</template>
