<script setup vapor lang="ts">
import { watchPostEffect, type PropType } from 'vue';
import { focusAtMount, type PopupContentReading } from './popupContent';

const props = defineProps({
  log: { type: Object as PropType<{ add(entry: PopupContentReading): void }>, required: true },
});

// A Vapor directive runs before the input enters the DOM.
function vFocusAtMount(element: HTMLInputElement) {
  watchPostEffect(() => props.log.add(focusAtMount(element)));
}
</script>

<template>
  <input v-focus-at-mount aria-label="Field" data-testid="field" />
</template>
