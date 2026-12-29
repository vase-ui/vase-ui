<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding } from '../common/element';
import { injectMeterRoot } from './root';
import type { MeterValueProps } from './types';

defineProps<MeterValueProps>();
defineSlots<{
  default?(scope: { formattedValue: string; value: number }): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
    formattedValue: string;
    value: number;
  }): unknown;
}>();

const meter = injectMeterRoot('Value');
const { element, setElement } = useElement<HTMLSpanElement>();
const own = useOwnBinding();

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  // `aria-valuetext` of the root has the same text. A server and a browser can write a number in
  // other ways.
  return { 'aria-hidden': 'true' as const, 'data-allow-mismatch': 'text' };
}

defineExpose({ element });
</script>

<!-- Vue allows a text mismatch only for an element whose one child is the text, so the text has a
branch with no slot. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      name="element"
      :props="merged"
      :elementRef="setElement"
      :formattedValue="meter.formattedValue"
      :value="meter.value"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :formattedValue="meter.formattedValue" :value="meter.value">{{
      meter.formattedValue
    }}</slot>
  </component>
  <span v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :formattedValue="meter.formattedValue" :value="meter.value">{{
      meter.formattedValue
    }}</slot>
  </span>
  <span v-else :aria-hidden="own('true')" :data-allow-mismatch="own('text')" :ref="setElement">
    {{ meter.formattedValue }}
  </span>
</template>
