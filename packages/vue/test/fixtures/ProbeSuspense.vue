<script setup lang="ts">
import MeasureHookWait from './MeasureHookWait.vue';

defineProps<{ gate: Promise<void> }>();
</script>

<template>
  <Suspense>
    <div>Ready<MeasureHookWait :gate /></div>
    <template #fallback>Wait</template>
  </Suspense>
</template>
