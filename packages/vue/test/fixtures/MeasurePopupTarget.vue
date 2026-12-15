<script setup lang="ts">
import { watch } from 'vue';

const props = defineProps<{
  scene: { open: boolean };
  target: string;
  record: (entry: string) => void;
}>();
for (const flush of ['sync', 'post'] as const) {
  watch(
    () => props.scene.open,
    () => props.record(`${flush} ${props.target}`),
    { flush },
  );
}
</script>

<template>
  <div :hidden="!scene.open" />
</template>
