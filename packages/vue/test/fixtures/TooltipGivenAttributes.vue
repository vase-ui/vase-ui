<script setup lang="ts">
import { onMounted, useTemplateRef, type Component } from 'vue';
import { Tooltip } from '../../src/tooltip';
import PartInShape from './PartInShape.vue';
import { shapeOf, type GivenAttributesProps } from './partShape';

// An open Tooltip with each of its parts, for `testGivenAttributes`. The popup has
// its place in the first frame. The input takes the focus then, for the option `popupTakesFocus`.
const props = defineProps<GivenAttributesProps>();
const input = useTemplateRef('input');
onMounted(() => requestAnimationFrame(() => input.value?.focus()));
</script>

<template>
  <Tooltip.Root default-open @open-change="onAct">
    <!-- The slot gets no `type`, because its element gives its own. -->
    <PartInShape
      :is="Tooltip.Trigger as Component"
      v-bind="shapeOf(props, 'Tooltip.Trigger', shape === 'slot' ? { type: 'button' } : {})"
    />
    <Tooltip.Portal>
      <PartInShape :is="Tooltip.Positioner" v-bind="shapeOf(props, 'Tooltip.Positioner')">
        <PartInShape :is="Tooltip.Popup" v-bind="shapeOf(props, 'Tooltip.Popup')">
          <PartInShape :is="Tooltip.Arrow" v-bind="shapeOf(props, 'Tooltip.Arrow')" />
          <PartInShape :is="Tooltip.Viewport" v-bind="shapeOf(props, 'Tooltip.Viewport')" />
        </PartInShape>
      </PartInShape>
    </Tooltip.Portal>
  </Tooltip.Root>
  <input ref="input" aria-label="Input" />
</template>
