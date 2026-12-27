<script setup lang="ts">
import type { PropType } from 'vue';
import { Toggle } from '../../src/toggle';
import { ToggleGroup } from '../../src/toggle-group';
import CallAtMount from './CallAtMount.vue';

// A group with the toggles `a` and `b`. `b` renders while `scene.b`, and a component in it calls
// `focus` in `onMounted`.
defineProps({
  scene: { type: Object as PropType<{ b: boolean }>, required: true },
  focus: { type: Function as PropType<() => void>, required: true },
});
</script>

<template>
  <ToggleGroup>
    <Toggle id="a">a</Toggle>
    <Toggle v-if="scene.b" id="b">b <CallAtMount :call="focus" /></Toggle>
  </ToggleGroup>
</template>
