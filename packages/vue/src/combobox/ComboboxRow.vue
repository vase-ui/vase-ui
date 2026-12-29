<script setup lang="ts">
import { provide } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectComboboxRoot, rowKey } from './root';
import type { ComboboxRowProps, ComboboxRowState } from './types';

defineProps<ComboboxRowProps>();
defineSlots<{
  default?(scope: { state: ComboboxRowState }): unknown;
  element?(scope: ElementSlotProps<ComboboxRowState>): unknown;
}>();

injectComboboxRoot('Row');
provide(rowKey, true);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state: ComboboxRowState = {};

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ role: 'row' });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :role="own('row')" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
