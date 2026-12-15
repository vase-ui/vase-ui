<script setup lang="ts">
const props = defineProps<{ gate?: Promise<void> }>();
await props.gate;
</script>

<template>
  <slot />
</template>
