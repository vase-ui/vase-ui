<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectProgressRoot } from './root';
import type { ProgressIndicatorProps, ProgressIndicatorState } from './types';

defineProps<ProgressIndicatorProps>();
defineSlots<{
  default?(scope: { state: ProgressIndicatorState }): unknown;
  element?(scope: ElementSlotProps<ProgressIndicatorState>): unknown;
}>();

const root = injectProgressRoot('Indicator');
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();

// While the progress is indeterminate, the element has no `style` of the part, not an empty one.
function ownProps() {
  if (root.percent === null) return root.attributes;
  const style = { insetInlineStart: 0, height: 'inherit', width: `${root.percent}%` };
  return { style, ...root.attributes };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="root.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </component>
  <div v-else v-bind="own(ownProps())" :ref="setElement">
    <slot :state="root.state" />
  </div>
</template>
