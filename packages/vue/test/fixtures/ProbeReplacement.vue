<script setup lang="ts">
import MeasureHookWait from './MeasureHookWait.vue';

defineProps<{ scene: { replace: boolean }; gate: Promise<void> }>();
</script>

<template>
  <Suspense>
    <div v-if="scene.replace">New<MeasureHookWait :gate /></div>
    <span v-else>Old</span>
  </Suspense>
</template>
