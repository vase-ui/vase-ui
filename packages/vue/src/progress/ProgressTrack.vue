<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectProgressRoot } from './root';
import type { ProgressTrackProps, ProgressTrackState } from './types';

defineProps<ProgressTrackProps>();
defineSlots<{
  default?(scope: { state: ProgressTrackState }): unknown;
  element?(scope: ElementSlotProps<ProgressTrackState>): unknown;
}>();

const root = injectProgressRoot('Track');
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return root.attributes;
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
  <div
    v-else
    :data-indeterminate="own(root.attributes['data-indeterminate'])"
    :data-progressing="root.attributes['data-progressing']"
    :data-complete="root.attributes['data-complete']"
    :ref="setElement"
  >
    <slot :state="root.state" />
  </div>
</template>
