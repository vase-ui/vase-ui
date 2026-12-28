<script setup lang="ts">
import { Avatar } from '../../src/avatar';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An Avatar with its fallback, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="Avatar.Root" v-bind="shapeOf(props, 'Avatar.Root')">
    <PartInShape :is="Avatar.Fallback" v-bind="shapeOf(props, 'Avatar.Fallback')" />
  </PartInShape>
</template>
