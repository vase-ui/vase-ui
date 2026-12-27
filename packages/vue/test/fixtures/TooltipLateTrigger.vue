<script setup lang="ts">
import { useTemplateRef, type Component, type PropType } from 'vue';
import { Tooltip } from '../../src/tooltip';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

// A root with a handle, open at the mount, and a trigger with that handle in an async component. The
// trigger hydrates after the root, when `gate` resolves.
const props = defineProps({
  // A server render gets its props as JSON, so it gets no handle.
  handle: {
    type: Object as PropType<InstanceType<typeof Tooltip.Handle>>,
    default: () => Tooltip.createHandle(),
  },
  gate: Promise as PropType<Promise<void>>,
});
const LateTrigger = defineFixtureAsyncComponent(async () => {
  await props.gate;
  return Tooltip.Trigger as unknown as Component;
});
const trigger = useTemplateRef('trigger');
defineExpose({ trigger });
</script>

<template>
  <Tooltip.Root :handle default-open>
    <Tooltip.Portal>
      <Tooltip.Positioner>
        <Tooltip.Popup data-testid="popup-t">Tooltip</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
  <LateTrigger ref="trigger" :handle id="trigger">Trigger</LateTrigger>
</template>
