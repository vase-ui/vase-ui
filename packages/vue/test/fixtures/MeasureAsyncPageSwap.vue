<script setup lang="ts">
import type { PropType } from 'vue';
import MeasureHookPage from './MeasureHookPage.vue';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

const props = defineProps({
  scene: { type: Object as PropType<{ page: string }>, required: true },
  gates: { type: Object as PropType<Record<string, Promise<void>>>, required: true },
  log: { type: Object as PropType<{ add(entry: string): void }>, required: true },
});
const Page = defineFixtureAsyncComponent(() => Promise.resolve(MeasureHookPage));
const pages = Object.fromEntries(
  Object.entries(props.gates).map(([name, gate]) => [
    name,
    defineFixtureAsyncComponent(() => gate.then(() => MeasureHookPage)),
  ]),
);
</script>

<template>
  <component :is="pages[scene.page] ?? Page" :key="scene.page" :name="scene.page" :log />
</template>
