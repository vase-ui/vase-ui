<script setup lang="ts">
import { Meter } from '../../src/meter';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Meter with a label, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Meter.Root" v-bind="shapeOf(props, 'Meter.Root', { value: 30 })">
    <PartInShape :is="Meter.Label" v-bind="shapeOf(props, 'Meter.Label')" />
    <PartInShape :is="Meter.Value" v-bind="shapeOf(props, 'Meter.Value')" />
    <PartInShape :is="Meter.Track" v-bind="shapeOf(props, 'Meter.Track')">
      <PartInShape :is="Meter.Indicator" v-bind="shapeOf(props, 'Meter.Indicator')" />
    </PartInShape>
  </PartInShape>
</template>
