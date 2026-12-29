<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { arrowAttributes, useArrowPart } from '../popup/arrow';
import { injectComboboxRoot, injectPositioner } from './root';
import type { ComboboxArrowProps, ComboboxArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<ComboboxArrowProps>();
defineSlots<{
  default?(scope: { state: ComboboxArrowState }): unknown;
  element?(scope: ElementSlotProps<ComboboxArrowState>): unknown;
}>();

const context = injectComboboxRoot('Arrow');
const placement = injectPositioner(context, 'Arrow');
const attrs = useAttrs();
const { element, setElement } = useArrowPart(placement);

const state = computed<ComboboxArrowState>(() => ({
  open: context.root.open,
  side: placement.side.value,
  align: placement.align.value,
  uncentered: placement.arrow.uncentered.value,
}));

function elementProps() {
  return mergeProps(arrowAttributes(placement), attrs);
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
