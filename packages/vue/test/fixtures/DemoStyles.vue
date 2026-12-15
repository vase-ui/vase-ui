<script setup lang="ts">
import TailwindButton from '../../../../docs/demos/button/hero/tailwind/index.vue';

defineProps<{ variant?: string; dark?: boolean }>();
</script>

<template>
  <div :class="{ dark }">
    <div v-if="variant === 'tailwind'" data-demo="tailwind"><TailwindButton /></div>
    <div v-else-if="variant === 'css-modules'" data-demo="css-modules"><div class="h-8" /></div>
    <div v-else class="h-8" />
  </div>
</template>
