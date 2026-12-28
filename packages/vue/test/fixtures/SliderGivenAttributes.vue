<script setup lang="ts">
import { Slider } from '../../src/slider';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Slider with one thumb, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Slider.Root" v-bind="shapeOf(props, 'Slider.Root', { defaultValue: 30 })">
    <PartInShape :is="Slider.Label" v-bind="shapeOf(props, 'Slider.Label')" />
    <PartInShape :is="Slider.Value" v-bind="shapeOf(props, 'Slider.Value')" />
    <PartInShape :is="Slider.Control" v-bind="shapeOf(props, 'Slider.Control')">
      <PartInShape :is="Slider.Track" v-bind="shapeOf(props, 'Slider.Track')">
        <PartInShape :is="Slider.Indicator" v-bind="shapeOf(props, 'Slider.Indicator')" />
        <PartInShape :is="Slider.Thumb" v-bind="shapeOf(props, 'Slider.Thumb')" />
      </PartInShape>
    </PartInShape>
  </PartInShape>
</template>
