<script setup lang="ts">
import { ContextMenu } from '../../src/context-menu';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An open ContextMenu with the parts that a Menu does not have, for `testGivenAttributes`.
const props = defineProps<GivenAttributesProps>();
</script>

<template>
  <ContextMenu.Root default-open>
    <PartInShape :is="ContextMenu.Trigger" v-bind="shapeOf(props, 'ContextMenu.Trigger')" />
    <ContextMenu.Portal>
      <PartInShape :is="ContextMenu.Positioner" v-bind="shapeOf(props, 'ContextMenu.Positioner')">
        <ContextMenu.Popup>Popup</ContextMenu.Popup>
      </PartInShape>
    </ContextMenu.Portal>
  </ContextMenu.Root>
</template>
