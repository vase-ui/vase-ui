<script setup lang="ts">
import type { Component, PropType } from 'vue';
import { Drawer } from '../../src/drawer';

// An open drawer in a provider, beside an indent. The popup and the indent render `part`, a
// component that gets `scene`, in `as`, or in the `element` slot with `slotted`.
defineProps({
  part: { type: Object as PropType<Component>, required: true },
  scene: { type: Object as PropType<{ tag: string; tick?: number }>, required: true },
  slotted: Boolean,
});
</script>

<template>
  <Drawer.Provider>
    <Drawer.Indent v-if="slotted">
      <template #element="{ props, elementRef }">
        <component :is="part" v-bind="props" :ref="elementRef" :scene="scene" data-testid="indent">
          Page
        </component>
      </template>
    </Drawer.Indent>
    <Drawer.Indent v-else :as="part" :scene="scene" data-testid="indent">Page</Drawer.Indent>
    <Drawer.Root default-open>
      <Drawer.Portal>
        <Drawer.Viewport class="drawer-of-scene-viewport">
          <Drawer.Popup v-if="slotted">
            <template #element="{ props, elementRef }">
              <component
                :is="part"
                v-bind="props"
                :ref="elementRef"
                :scene="scene"
                data-testid="popup"
                class="drawer-of-scene-popup"
              >
                Text
              </component>
            </template>
          </Drawer.Popup>
          <Drawer.Popup
            v-else
            :as="part"
            :scene="scene"
            data-testid="popup"
            class="drawer-of-scene-popup"
          >
            Text
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  </Drawer.Provider>
</template>

<style>
.drawer-of-scene-viewport {
  position: fixed;
  inset: 0;
}
.drawer-of-scene-popup {
  position: fixed;
  inset: auto 0 0;
  height: 300px;
  background: white;
  transform: translateY(var(--drawer-swipe-movement-y));
}
</style>
