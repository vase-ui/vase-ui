<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useLiveRegionReady } from '../common/liveRegion';
import { injectComboboxRoot } from './root';
import type { ComboboxStatusProps, ComboboxStatusState } from './types';

defineProps<ComboboxStatusProps>();
defineSlots<{
  default?(scope: { state: ComboboxStatusState }): unknown;
  element?(scope: ElementSlotProps<ComboboxStatusState>): unknown;
}>();

injectComboboxRoot('Status');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const ready = useLiveRegionReady();
const state: ComboboxStatusState = {};

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot v-if="ready" :state="state" />
  </component>
  <div
    v-else
    :role="own('status')"
    :aria-live="own('polite')"
    :aria-atomic="own('true')"
    :ref="setElement"
  >
    <slot v-if="ready" :state="state" />
  </div>
</template>
