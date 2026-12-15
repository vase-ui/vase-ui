<script setup lang="ts">
import { computed, provide } from 'vue';
import MeasureHighlightItem from './MeasureHighlightItem.vue';

const props = defineProps<{
  scene: { highlighted: number };
  perItem: boolean;
  count: (highlighted: boolean) => string | undefined;
}>();
provide(
  'state',
  computed(() => ({ highlighted: props.scene.highlighted })),
);
</script>

<template>
  <MeasureHighlightItem v-for="index in 300" :key="index" :index :per-item :count />
</template>
