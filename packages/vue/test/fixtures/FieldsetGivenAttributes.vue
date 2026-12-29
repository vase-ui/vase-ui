<script setup lang="ts">
import { Fieldset } from '../../src/fieldset';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Fieldset with a legend, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Fieldset.Root" v-bind="shapeOf(props, 'Fieldset.Root')">
    <PartInShape :is="Fieldset.Legend" v-bind="shapeOf(props, 'Fieldset.Legend')" />
  </PartInShape>
</template>
