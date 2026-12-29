<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useOwnBinding, type ElementSlotProps } from '../common/element';
import { arrowAttributes, useArrowPart } from '../popup/arrow';
import { injectPositioner, injectTooltipRoot } from './root';
import type { TooltipArrowProps, TooltipArrowState } from './types';

defineProps<TooltipArrowProps>();
defineSlots<{
  default?(scope: { state: TooltipArrowState }): unknown;
  element?(scope: ElementSlotProps<TooltipArrowState>): unknown;
}>();

const context = injectTooltipRoot('Arrow');
const placement = injectPositioner('Arrow');
const { element, setElement } = useArrowPart(placement);
const own = useOwnBinding();

const state = computed<TooltipArrowState>(() => ({
  open: context.root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
  instant: context.instant,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { ...arrowAttributes(placement), 'data-instant': context.instant };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :aria-hidden="own('true')"
    :style="placement.arrow.style.value"
    :data-side="placement.side.value"
    :data-align="placement.align.value"
    :data-uncentered="placement.arrow.uncentered.value ? '' : undefined"
    :data-instant="context.instant"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
