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
  // The root has the text in `aria-valuetext`.
  return { 'aria-hidden': 'true', ...root.attributes };
}

defineExpose({ element });
</script>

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
  <span
    v-else
    :aria-hidden="own('true')"
    :data-indeterminate="root.attributes['data-indeterminate']"
    :data-progressing="root.attributes['data-progressing']"
    :data-complete="root.attributes['data-complete']"
    :ref="setElement"
  >
    <slot
      v-if="$slots.default"
      :formattedValue="root.formattedValue"
      :value="root.value"
      :state="root.state"
    />
    <template v-else-if="root.formattedValue !== null">{{ root.formattedValue }}</template>
  </span>
</template>
