<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectProgressRoot } from './root';
import type { ProgressValueProps, ProgressValueState } from './types';

defineProps<ProgressValueProps>();
defineSlots<{
  default?(scope: {
    formattedValue: string | null;
    value: number | null;
    state: ProgressValueState;
  }): unknown;
  element?(
    scope: ElementSlotProps<ProgressValueState> & {
      formattedValue: string | null;
      value: number | null;
    },
  ): unknown;
}>();

const root = injectProgressRoot('Value');
const { element, setElement } = useElement<HTMLSpanElement>();
const own = useOwnBinding();

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  // The root has the text in `aria-valuetext`. A server and a browser can write a number in other
  // ways.
  return { 'aria-hidden': 'true' as const, 'data-allow-mismatch': 'text', ...root.attributes };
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
      :state="root.state"
      :formattedValue="root.formattedValue"
      :value="root.value"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot
      v-if="$slots.default"
      :formattedValue="root.formattedValue"
      :value="root.value"
      :state="root.state"
    />
    <template v-else-if="root.formattedValue !== null">{{ root.formattedValue }}</template>
  </component>
  <span v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :formattedValue="root.formattedValue" :value="root.value" :state="root.state" />
  </span>
  <span
    v-else
    :aria-hidden="own('true')"
    :data-allow-mismatch="own('text')"
    :data-indeterminate="root.attributes['data-indeterminate']"
    :data-progressing="root.attributes['data-progressing']"
    :data-complete="root.attributes['data-complete']"
    :ref="setElement"
  >
    {{ root.formattedValue }}
  </span>
</template>
