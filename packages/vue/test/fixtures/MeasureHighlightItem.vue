<script setup lang="ts">
import { computed, inject, type ComputedRef } from 'vue';

const props = defineProps<{
  index: number;
  perItem: boolean;
  count: (highlighted: boolean) => string | undefined;
}>();
const state = inject<ComputedRef<{ highlighted: number }>>('state')!;
const highlighted = computed(() => state.value.highlighted === props.index);
</script>

<template>
  <div :data-highlighted="count(perItem ? highlighted : state.highlighted === index)">
    {{ index }}
  </div>
</template>
