<script setup vapor lang="ts">
import { useSlots, type Slots } from 'vue';

// A slot is a label function. The Vapor compiler makes it return a block.
let labels: Slots;
function Labels() {
  labels = useSlots();
  return [];
}
defineExpose({
  get labels() {
    return labels;
  },
});
</script>

<template>
  <Labels>
    <template #apple><b>Apple</b></template>
    <template #banana><i>Banana</i></template>
    <template #pick><span data-testid="placeholder">Pick one</span></template>
    <template #label><span data-testid="node">Label</span></template>
    <template #bold><strong>Bold Text</strong></template>
    <template #italic><em>Italic Text</em></template>
    <template #select><span data-testid="placeholder">Select one</span></template>
    <template #title><strong>Bold</strong></template>
    <template #failure>Save failed</template>
  </Labels>
</template>
