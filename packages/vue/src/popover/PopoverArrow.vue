<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { useArrowPart } from '../popup/arrow';
import { injectPopoverRoot, injectPositioner } from './root';
import type { PopoverArrowProps, PopoverArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<PopoverArrowProps>();
defineSlots<{
  default?(scope: { state: PopoverArrowState }): unknown;
  element?(scope: ElementSlotProps<PopoverArrowState>): unknown;
}>();

const { root } = injectPopoverRoot('Arrow');
const placement = injectPositioner('Arrow');
const attrs = useAttrs();
const { element, setElement, attributes } = useArrowPart(placement);

const state = computed<PopoverArrowState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
}));

function elementProps() {
  return mergeProps(attributes(), attrs);
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
