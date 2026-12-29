<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { ComboboxIconProps, ComboboxIconState } from './types';

defineProps<ComboboxIconProps>();
defineSlots<{
  default?(scope: { state: ComboboxIconState }): unknown;
  element?(scope: ElementSlotProps<ComboboxIconState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state: ComboboxIconState = {};

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ 'aria-hidden': 'true' });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">▼</slot>
  </component>
  <span v-else :aria-hidden="own('true')" :ref="setElement">
    <slot :state="state">▼</slot>
  </span>
</template>
