<script setup lang="ts">
import { NumberField } from '../../src/number-field';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A NumberField with a value, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape
    :is="NumberField.Root"
    v-bind="shapeOf(props, 'NumberField.Root', { defaultValue: 5, onValueChange: onAct })"
  >
    <PartInShape :is="NumberField.ScrubArea" v-bind="shapeOf(props, 'NumberField.ScrubArea')" />
    <PartInShape :is="NumberField.Group" v-bind="shapeOf(props, 'NumberField.Group')">
      <PartInShape :is="NumberField.Decrement" v-bind="shapeOf(props, 'NumberField.Decrement')" />
      <PartInShape :is="NumberField.Input" v-bind="shapeOf(props, 'NumberField.Input')" />
      <PartInShape :is="NumberField.Increment" v-bind="shapeOf(props, 'NumberField.Increment')" />
    </PartInShape>
  </PartInShape>
</template>
