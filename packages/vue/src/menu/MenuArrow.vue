<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { arrowAttributes, useArrowPart } from '../popup/arrow';
import { injectMenu, injectPositioner } from './root';
import type { MenuArrowProps, MenuArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<MenuArrowProps>();
defineSlots<{
  default?(scope: { state: MenuArrowState }): unknown;
  element?(scope: ElementSlotProps<MenuArrowState>): unknown;
}>();

const { root } = injectMenu('Arrow');
const placement = injectPositioner('Arrow');
const attrs = useAttrs();
const { element, setElement } = useArrowPart(placement);

const state = computed<MenuArrowState>(() => ({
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
