<script setup lang="ts">
import { useTemplateRef, type Component, type PropType } from 'vue';
import { Menu } from '../../src/menu';
import { defineFixtureAsyncComponent } from './defineVaporAsyncComponent';

// A root with a handle, open at the mount, and a trigger with that handle in an async component. The
// trigger hydrates after the root, when `gate` resolves.
const props = defineProps({
  // A server render gets its props as JSON, so it gets no handle.
  handle: {
    type: Object as PropType<InstanceType<typeof Menu.Handle>>,
    default: () => Menu.createHandle(),
  },
  gate: Promise as PropType<Promise<void>>,
});
const LateTrigger = defineFixtureAsyncComponent(async () => {
  await props.gate;
  return Menu.Trigger as unknown as Component;
});
const trigger = useTemplateRef('trigger');
defineExpose({ trigger });
</script>

<template>
  <Menu.Root :handle default-open :modal="false">
    <Menu.Portal>
      <Menu.Positioner>
        <Menu.Popup><Menu.Item>Item</Menu.Item></Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
  <LateTrigger ref="trigger" :handle id="trigger">Trigger</LateTrigger>
</template>
