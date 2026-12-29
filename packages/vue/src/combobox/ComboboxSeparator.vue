<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { ComboboxSeparatorProps, ComboboxSeparatorState } from './types';

const props = withDefaults(defineProps<ComboboxSeparatorProps>(), { orientation: 'horizontal' });
defineSlots<{
  default?(scope: { state: ComboboxSeparatorState }): unknown;
  element?(scope: ElementSlotProps<ComboboxSeparatorState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<ComboboxSeparatorState>(() => ({ orientation: props.orientation }));

// The attributes of the template, for `as` and the `element` slot.
// The role `presentation` takes no `aria-orientation`, so the attribute says the orientation.
function ownProps() {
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
