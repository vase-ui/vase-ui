<script setup lang="ts">
import { watchPostEffect, type PropType } from 'vue';
import { focusAtMount, type PopupContentReading } from './popupContent';

const props = defineProps({
  log: { type: Object as PropType<{ add(entry: PopupContentReading): void }>, required: true },
});

function vFocusAtMount(element: HTMLInputElement) {
  const read = () => props.log.add(focusAtMount(element));
  // A Vapor directive can run before insertion. A later read of a connected input can miss v-show.
  if (element.isConnected) read();
  else watchPostEffect(read);
}
</script>

<template>
  <input v-focus-at-mount aria-label="Field" data-testid="field" />
</template>
