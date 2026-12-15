<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef } from 'vue';

defineProps<{ id: string; item: { dir: string; none: boolean } }>();
const element = useTemplateRef<HTMLElement>('element');
onBeforeUnmount(() => {
  const el = element.value!;
  el.dataset.unmount = el.className;
});
</script>

<template>
  <div
    ref="element"
    :data-id="id"
    :data-dir="item.dir"
    :style="{ transition: item.none ? 'none' : undefined }"
  >
    {{ id }}
  </div>
</template>
