<script setup lang="ts">
import type { Component, PropType } from 'vue';

defineOptions({ inheritAttrs: false });

// A part with its element in the `element` slot, while `scene.shown` is not `false`. `scene.id` is
// the start of the `id` that the slot gives to the element. With `null`, the slot takes the `id`
// away, and with no value the element keeps the `id` of the part.
const props = defineProps({
  part: { type: Object as PropType<Component>, required: true },
  name: { type: String, required: true },
  scene: {
    type: Object as PropType<{ id?: string | null; shown?: boolean }>,
    required: true,
  },
});

function ofSlot() {
  const { id } = props.scene;
  return id === undefined ? {} : { id: id === null ? undefined : `${id}-${props.name}` };
}
</script>

<template>
  <component :is="part" v-if="scene.shown !== false" v-bind="$attrs">
    <template #element="{ props: partProps, elementRef }">
      <span v-bind="{ ...partProps, ...ofSlot() }" :ref="elementRef" :data-part="name">Name</span>
    </template>
  </component>
</template>
