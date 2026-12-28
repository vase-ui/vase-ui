<script setup lang="ts">
import type { Component } from 'vue';
import { Radio } from '../../src/radio';
import { RadioGroup } from '../../src/radio-group';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A group of one Radio, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="RadioGroup as Component" v-bind="shapeOf(props, 'RadioGroup')">
    <PartInShape :is="Radio as Component" v-bind="shapeOf(props, 'Radio', { value: 'red' })" />
  </PartInShape>
</template>
