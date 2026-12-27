<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { useArrowPart } from '../popup/arrow';
import { injectPositioner, injectTooltipRoot } from './root';
import type { TooltipArrowProps, TooltipArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<TooltipArrowProps>();
defineSlots<{
  default?(scope: { state: TooltipArrowState }): unknown;
  element?(scope: ElementSlotProps<TooltipArrowState>): unknown;
}>();

const context = injectTooltipRoot('Arrow');
const placement = injectPositioner('Arrow');
const attrs = useAttrs();
const { element, setElement, attributes } = useArrowPart(placement);

const state = computed<TooltipArrowState>(() => ({
  open: context.root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
  instant: context.instant,
}));

function elementProps() {
  return mergeProps(attributes(), { 'data-instant': state.value.instant }, attrs);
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
