<script setup lang="ts">
import { useTemplateRef, type PropType } from 'vue';

// A component that renders the tag of `scene` and exposes its element. A new tag gives a new
// element with no render of the parent.
defineProps({ scene: { type: Object as PropType<{ tag: string }>, required: true } });
const element = useTemplateRef<HTMLElement>('element');
defineExpose({ element });
</script>

<template>
  <component :is="scene.tag" ref="element"><slot /></component>
</template>
