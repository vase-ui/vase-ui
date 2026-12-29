<script setup lang="ts">
import { Button } from '../../src/button';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Button, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Button" v-bind="shapeOf(props, 'Button')" />
</template>
