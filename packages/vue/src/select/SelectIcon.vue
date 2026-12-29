<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectSelectRoot } from './root';
import type { SelectIconProps, SelectIconState } from './types';

defineProps<SelectIconProps>();
defineSlots<{
  /** The content. The default is `▼`. */
  default?(scope: { state: SelectIconState }): unknown;
  element?(scope: ElementSlotProps<SelectIconState>): unknown;
}>();

const { root } = injectSelectRoot('Icon');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<SelectIconState>(() => ({ open: root.open }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  // A `<span>` has no `aria-expanded`, so the attribute gives the open state.
  return { 'aria-hidden': 'true', 'data-popup-open': root.open ? '' : undefined };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">▼</slot>
  </component>
  <span
    v-else
    :aria-hidden="own('true')"
    :data-popup-open="root.open ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state">▼</slot>
  </span>
</template>
