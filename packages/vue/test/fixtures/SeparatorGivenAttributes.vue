<script setup lang="ts">
import { Separator } from '../../src/separator';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Separator, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Separator" v-bind="shapeOf(props, 'Separator')" />
</template>
