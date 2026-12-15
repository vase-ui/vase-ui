<script setup lang="ts">
defineProps<{ id: string }>();
</script>

<template>
  <slot name="element" :props="{ 'data-id': id }" />
</template>
