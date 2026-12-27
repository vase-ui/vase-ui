<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../common/element';
import { useArrowPart } from '../popup/arrow';
import { injectPreviewCardRoot, injectPositioner } from './root';
import type { PreviewCardArrowProps, PreviewCardArrowState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<PreviewCardArrowProps>();
defineSlots<{
  default?(scope: { state: PreviewCardArrowState }): unknown;
  element?(scope: ElementSlotProps<PreviewCardArrowState>): unknown;
}>();

const { root } = injectPreviewCardRoot('Arrow');
const placement = injectPositioner('Arrow');
const attrs = useAttrs();
const { element, setElement, attributes } = useArrowPart(placement);

const state = computed<PreviewCardArrowState>(() => ({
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
