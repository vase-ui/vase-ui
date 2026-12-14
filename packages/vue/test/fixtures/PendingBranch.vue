<script setup lang="ts">
import MeasureHookWait from './MeasureHookWait.vue';

const props = defineProps<{ gate?: Promise<void> }>();
const wait = props.gate ?? new Promise<void>(() => {});
</script>

<template>
  <Suspense>
    <div>
      <slot />
      <MeasureHookWait :gate="wait" />
    </div>
    <template #fallback>
      <span data-pending />
    </template>
  </Suspense>
</template>
