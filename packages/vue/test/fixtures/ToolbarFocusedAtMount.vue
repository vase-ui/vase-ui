<script setup lang="ts">
import type { PropType } from 'vue';
import { Toolbar } from '../../src/toolbar';
import CallAtMount from './CallAtMount.vue';

// A toolbar with the buttons `a` and `b`. `b` renders while `scene.b`, and a component in it calls
// `focus` in `onMounted`.
defineProps({
  scene: { type: Object as PropType<{ b: boolean }>, required: true },
  focus: { type: Function as PropType<() => void>, required: true },
});
</script>

<template>
  <Toolbar.Root>
    <Toolbar.Button id="a">a</Toolbar.Button>
    <Toolbar.Button v-if="scene.b" id="b">b <CallAtMount :call="focus" /></Toolbar.Button>
  </Toolbar.Root>
</template>
