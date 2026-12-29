<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useScrollArrow } from './scrollArrow';
import type { SelectScrollDownArrowProps, SelectScrollDownArrowState } from './types';

const props = withDefaults(defineProps<SelectScrollDownArrowProps>(), { keepMounted: false });
defineSlots<{
  /** The content. The default is `▼`. */
  default?(scope: { state: SelectScrollDownArrowState }): unknown;
  element?(scope: ElementSlotProps<SelectScrollDownArrowState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const { state, rendered, listeners } = useScrollArrow('down', element, () => props.keepMounted);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    'aria-hidden': 'true',
    hidden: state.value.visible ? undefined : true,
    style: { position: 'absolute' },
    'data-side': state.value.side,
    ...listeners,
  };
}

defineExpose({ element });
</script>

<!-- The arrow is in the DOM while it shows, so a `<Transition>` around the part animates it. -->
<template>
  <MergedProps v-if="rendered && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="rendered && as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">▼</slot>
  </component>
  <div
    v-else-if="rendered"
    :aria-hidden="own('true')"
    :hidden="state.visible ? undefined : true"
    :style="{ position: 'absolute' }"
    :data-side="state.side"
    :onPointerover="listeners.onPointerover"
    :onPointermove="listeners.onPointermove"
    :onPointerleave="listeners.onPointerleave"
    :ref="setElement"
  >
    <slot :state="state">▼</slot>
  </div>
</template>
