<script setup lang="ts">
import type { PropType } from 'vue';

const props = defineProps({
  // The fixture calls `call` in `setup`.
  call: { type: Function as PropType<() => void>, default: undefined },
  capture: { type: Function as PropType<() => void>, default: undefined },
  bubble: { type: Function as PropType<() => void>, default: undefined },
});
props.call?.();
</script>

<template>
  <div @click.capture="props.capture?.()" @click="props.bubble?.()" />
</template>
