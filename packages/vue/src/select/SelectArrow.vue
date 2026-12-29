<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useOwnBinding, type ElementSlotProps } from '../common/element';
import { arrowAttributes, useArrowPart } from '../popup/arrow';
import { injectSelectPositioner, injectSelectRoot } from './root';
import type { SelectArrowProps, SelectArrowState } from './types';

defineProps<SelectArrowProps>();
defineSlots<{
  default?(scope: { state: SelectArrowState }): unknown;
  element?(scope: ElementSlotProps<SelectArrowState>): unknown;
}>();

const { root } = injectSelectRoot('Arrow');
const placement = injectSelectPositioner('Arrow');
const aligned = computed(() => placement.side.value === 'none');
const { element, setElement } = useArrowPart(placement);
const own = useOwnBinding();

const state = computed<SelectArrowState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return arrowAttributes(placement);
}

defineExpose({ element });
</script>

<!-- A popup that covers the trigger points to nothing, so it has no arrow. -->
<template>
  <MergedProps v-if="!aligned && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="!aligned && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else-if="!aligned"
    :aria-hidden="own('true')"
    :style="placement.arrow.style.value"
    :data-side="placement.side.value"
    :data-align="placement.align.value"
    :data-uncentered="placement.arrow.uncentered.value ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
