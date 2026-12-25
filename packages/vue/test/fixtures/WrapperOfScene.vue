<script setup lang="ts">
import { useTemplateRef, type PropType } from 'vue';
import ElementOfScene from './ElementOfScene.vue';

// A wrapper whose root is `ElementOfScene`. A new tick renders the root and not the wrapper.
defineProps({
  scene: { type: Object as PropType<{ tag: string; tick?: number }>, required: true },
});
const inner = useTemplateRef<{ element: HTMLElement | null }>('inner');
defineExpose({
  get element() {
    return inner.value?.element;
  },
});
</script>

<template>
  <ElementOfScene ref="inner" :scene="scene"><slot /></ElementOfScene>
</template>
