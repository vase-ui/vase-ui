<script setup lang="ts">
import MeasureToastItem from './MeasureToastItem.vue';
import MeasureToastSlot from './MeasureToastSlot.vue';

defineProps<{
  scene: { list: string[] };
  items?: Record<string, { dir: string; none: boolean }>;
  slotRoot?: boolean;
  duration?: number;
}>();
</script>

<template>
  <TransitionGroup v-if="items" name="t">
    <MeasureToastItem v-for="id in scene.list" :key="id" :id :item="items[id]" />
  </TransitionGroup>
  <TransitionGroup v-else-if="slotRoot" name="t">
    <MeasureToastSlot v-for="id in scene.list" :key="id" :id>
      <template #element="{ props }">
        <section v-bind="props">{{ id }}</section>
      </template>
    </MeasureToastSlot>
  </TransitionGroup>
  <TransitionGroup v-else name="t" :duration>
    <div v-for="id in scene.list" :key="id" :data-id="id">
      <div class="inner">{{ id }}</div>
    </div>
  </TransitionGroup>
</template>
