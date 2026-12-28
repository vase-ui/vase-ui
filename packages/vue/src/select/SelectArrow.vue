<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { arrowAttributes, useArrowPart } from '../popup/arrow';
import { injectSelectPositioner, injectSelectRoot } from './root';
import type { SelectArrowProps, SelectArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<SelectArrowProps>();
defineSlots<{
  default?(scope: { state: SelectArrowState }): unknown;
  element?(scope: ElementSlotProps<SelectArrowState>): unknown;
}>();

const { root } = injectSelectRoot('Arrow');
const placement = injectSelectPositioner('Arrow');
const aligned = computed(() => placement.side.value === 'none');
const attrs = useAttrs();
const { element, setElement } = useArrowPart(placement);

const state = computed<SelectArrowState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
}));

function elementProps() {
  return mergeProps(arrowAttributes(placement), attrs);
}

defineExpose({ element });
</script>

<!-- A popup that covers the trigger points to nothing, so it has no arrow. -->
<template>
  <slot
    v-if="!aligned && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="!aligned && as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else-if="!aligned" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
