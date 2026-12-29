<script setup lang="ts">
import { Checkbox } from '../../src/checkbox';
import { CheckboxGroup } from '../../src/checkbox-group';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A group of one Checkbox, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="CheckboxGroup" v-bind="shapeOf(props, 'CheckboxGroup')">
    <PartInShape
      :is="Checkbox"
      v-bind="shapeOf(props, 'Checkbox', { value: 'red', onCheckedChange: onAct })"
    />
  </PartInShape>
</template>
