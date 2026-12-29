<script setup lang="ts">
import { Switch } from '../../src/switch';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Switch, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Switch" v-bind="shapeOf(props, 'Switch', { onCheckedChange: onAct })" />
</template>
