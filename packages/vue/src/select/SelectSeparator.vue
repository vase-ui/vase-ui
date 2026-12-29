<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { SelectSeparatorProps, SelectSeparatorState } from './types';

const props = withDefaults(defineProps<SelectSeparatorProps>(), { orientation: 'horizontal' });
defineSlots<{
  default?(scope: { state: SelectSeparatorState }): unknown;
  element?(scope: ElementSlotProps<SelectSeparatorState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<SelectSeparatorState>(() => ({ orientation: props.orientation }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  // The role `presentation` takes no `aria-orientation`.
  return { role: 'presentation', 'data-orientation': props.orientation };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else :role="own('presentation')" :data-orientation="orientation" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
