<script setup lang="ts">
import type { Component } from 'vue';
import { Popover } from '../../src/popover';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// A Popover with each of its parts, for `testGivenAttributes`. It is open for each part but its
// trigger.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <Popover.Root :default-open="part !== 'Popover.Trigger'" @open-change="onAct">
    <PartInShape :is="Popover.Trigger as Component" v-bind="shapeOf(props, 'Popover.Trigger')" />
    <Popover.Portal>
      <PartInShape :is="Popover.Backdrop" v-bind="shapeOf(props, 'Popover.Backdrop')" />
      <PartInShape :is="Popover.Positioner" v-bind="shapeOf(props, 'Popover.Positioner')">
        <PartInShape :is="Popover.Popup" v-bind="shapeOf(props, 'Popover.Popup')">
          <PartInShape :is="Popover.Arrow" v-bind="shapeOf(props, 'Popover.Arrow')" />
          <PartInShape :is="Popover.Title" v-bind="shapeOf(props, 'Popover.Title')" />
          <PartInShape :is="Popover.Description" v-bind="shapeOf(props, 'Popover.Description')" />
          <PartInShape :is="Popover.Viewport" v-bind="shapeOf(props, 'Popover.Viewport')" />
          <PartInShape :is="Popover.Close" v-bind="shapeOf(props, 'Popover.Close')" />
        </PartInShape>
      </PartInShape>
    </Popover.Portal>
  </Popover.Root>
</template>
