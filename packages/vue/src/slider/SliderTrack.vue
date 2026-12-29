<script setup lang="ts">
import type { CSSProperties } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectSlider } from './root';
import type { SliderTrackProps, SliderTrackState } from './types';

defineProps<SliderTrackProps>();

defineSlots<{
  default?(scope: { state: SliderTrackState }): unknown;
  element?(scope: ElementSlotProps<SliderTrackState>): unknown;
}>();

const slider = injectSlider('Track');
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
// The thumbs and the indicator have their places in the track.
const style: CSSProperties = { position: 'relative' };

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { ...slider.attributes, style };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="slider.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="slider.state" />
  </component>
  <div
    v-else
    :data-orientation="own(slider.attributes['data-orientation'])"
    :data-disabled="slider.attributes['data-disabled']"
    :data-valid="slider.attributes['data-valid']"
    :data-invalid="slider.attributes['data-invalid']"
    :data-touched="slider.attributes['data-touched']"
    :data-dirty="slider.attributes['data-dirty']"
    :data-dragging="slider.attributes['data-dragging']"
    :style="style"
    :ref="setElement"
  >
    <slot :state="slider.state" />
  </div>
</template>
