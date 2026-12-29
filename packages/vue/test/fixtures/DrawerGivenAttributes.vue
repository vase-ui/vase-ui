<script setup lang="ts">
import type { Component } from 'vue';
import { Drawer } from '../../src/drawer';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Drawer with each part of its own, for `testGivenAttributes`. It is open for a part in its portal.
const props = defineProps<GivenAttributesProps>();
const inPortal = ['Backdrop', 'Viewport', 'Popup', 'Content'].includes(
  props.part.replace('Drawer.', ''),
);
</script>

<template>
  <Drawer.Provider>
    <PartInShape :is="Drawer.IndentBackground" v-bind="shapeOf(props, 'Drawer.IndentBackground')" />
    <PartInShape :is="Drawer.Indent" v-bind="shapeOf(props, 'Drawer.Indent')">
      <Drawer.Root :default-open="inPortal" :modal="false">
        <PartInShape :is="Drawer.SwipeArea" v-bind="shapeOf(props, 'Drawer.SwipeArea')" />
        <PartInShape :is="Drawer.Trigger as Component" v-bind="shapeOf(props, 'Drawer.Trigger')" />
        <Drawer.Portal>
          <PartInShape :is="Drawer.Backdrop" v-bind="shapeOf(props, 'Drawer.Backdrop')" />
          <PartInShape :is="Drawer.Viewport" v-bind="shapeOf(props, 'Drawer.Viewport')">
            <PartInShape :is="Drawer.Popup" v-bind="shapeOf(props, 'Drawer.Popup')">
              <!-- The popup writes its height some frames after the open. It has none here. -->
              <div style="position: fixed">
                <PartInShape :is="Drawer.Content" v-bind="shapeOf(props, 'Drawer.Content')" />
              </div>
            </PartInShape>
          </PartInShape>
        </Drawer.Portal>
      </Drawer.Root>
    </PartInShape>
  </Drawer.Provider>
</template>
