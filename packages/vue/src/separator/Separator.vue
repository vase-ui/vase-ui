<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import type { SeparatorProps, SeparatorState } from './types';

const props = withDefaults(defineProps<SeparatorProps>(), { orientation: 'horizontal' });
defineSlots<{
  /** Content, such as a glyph between two groups. Assistive technology does not read it. */
  default?(scope: { state: SeparatorState }): unknown;
  element?(scope: ElementSlotProps<SeparatorState>): unknown;
}>();

const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
const state = computed<SeparatorState>(() => ({ orientation: props.orientation }));

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ role: 'separator', 'aria-orientation': props.orientation });

defineExpose({ element });
</script>

<!-- A server writes no content in a void element, such as an `<hr>` in `as`, and the hydration
reads an empty slot as content. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as && $slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement" />
  <div v-else :role="own('separator')" :aria-orientation="orientation" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
