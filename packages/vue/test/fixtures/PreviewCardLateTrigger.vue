<script setup lang="ts">
import { useTemplateRef, type Component, type PropType } from 'vue';
import { PreviewCard } from '../../src/preview-card';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

// A root with a handle, open at the mount, and a trigger with that handle in an async component. The
// trigger hydrates after the root, when `gate` resolves.
const props = defineProps({
  // A server render gets its props as JSON, so it gets no handle.
  handle: {
    type: Object as PropType<InstanceType<typeof PreviewCard.Handle>>,
    default: () => PreviewCard.createHandle(),
  },
  gate: Promise as PropType<Promise<void>>,
});
const LateTrigger = defineFixtureAsyncComponent(async () => {
  await props.gate;
  return PreviewCard.Trigger as unknown as Component;
});
const trigger = useTemplateRef('trigger');
defineExpose({ trigger });
</script>

<template>
  <PreviewCard.Root :handle default-open>
    <PreviewCard.Portal>
      <PreviewCard.Positioner>
        <PreviewCard.Popup data-testid="popup">Card</PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </PreviewCard.Root>
  <LateTrigger ref="trigger" :handle id="trigger">Trigger</LateTrigger>
</template>
