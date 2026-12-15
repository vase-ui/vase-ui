<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{ demos: { Demo: Component; variant: string; testId?: string }[] }>();
</script>

<template>
  <div>
    <div
      v-for="({ Demo, variant, testId }, index) in demos"
      :key="index"
      :data-demo="variant"
      :data-testid="testId"
    >
      <component :is="Demo" />
    </div>
  </div>
</template>
