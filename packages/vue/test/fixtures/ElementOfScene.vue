<script setup lang="ts">
import { useTemplateRef, type PropType } from 'vue';

// A component that renders the tag of `scene` and exposes its element. A new tag gives a new
// element with no render of the parent. A new tick renders the same element and writes its
// attributes again, also in Vapor, because one `v-bind` holds them.
defineOptions({ inheritAttrs: false });
defineProps({
  scene: { type: Object as PropType<{ tag: string; tick?: number }>, required: true },
});
const element = useTemplateRef<HTMLElement>('element');
defineExpose({ element });
</script>

<template>
  <component :is="scene.tag" ref="element" v-bind="$attrs" :data-tick="scene.tick"
    ><slot
  /></component>
</template>
