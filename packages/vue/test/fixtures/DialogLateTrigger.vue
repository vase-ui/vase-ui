<script setup lang="ts">
import { defineAsyncComponent, useTemplateRef, type Component, type PropType } from 'vue';
import { Dialog } from '../../src/dialog';
import { defineVaporAsyncComponent } from './defineVaporAsyncComponent';

// A root with a handle, open at the mount, and a trigger with that handle in an async component. The
// trigger hydrates after the root, when `gate` resolves.
const props = defineProps({
  vapor: Boolean,
  // A server render gets its props as JSON, so it gets no handle.
  handle: {
    type: Object as PropType<InstanceType<typeof Dialog.Handle>>,
    default: () => Dialog.createHandle(),
  },
  gate: Promise as PropType<Promise<void>>,
});
// The type of `defineAsyncComponent` does not take a generic SFC.
const defineAsync = props.vapor ? defineVaporAsyncComponent : defineAsyncComponent;
const LateTrigger = defineAsync(async () => {
  await props.gate;
  return Dialog.Trigger as unknown as Component;
});
const trigger = useTemplateRef('trigger');
defineExpose({ trigger });
</script>

<template>
  <Dialog.Root :handle default-open :modal="false">
    <Dialog.Portal>
      <Dialog.Popup data-testid="popup">Dialog</Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
  <LateTrigger v-if="vapor" ref="trigger" :handle id="trigger">Trigger</LateTrigger>
  <Suspense v-else>
    <LateTrigger :handle id="trigger">Trigger</LateTrigger>
  </Suspense>
</template>
