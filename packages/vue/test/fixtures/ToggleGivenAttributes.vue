<script setup lang="ts">
import type { Component } from 'vue';
import { Toggle } from '../../src/toggle';
import { ToggleGroup } from '../../src/toggle-group';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A group of one Toggle, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <PartInShape :is="ToggleGroup as Component" v-bind="shapeOf(props, 'ToggleGroup')">
    <PartInShape
      :is="Toggle"
      v-bind="shapeOf(props, 'Toggle', { value: 'bold', onPressedChange: onAct })"
    />
  </PartInShape>
</template>
