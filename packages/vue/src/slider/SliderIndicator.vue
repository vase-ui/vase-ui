<script setup lang="ts">
import { computed, onMounted, shallowRef, watch, type CSSProperties } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectSlider } from './root';
import type { SliderIndicatorProps, SliderIndicatorState } from './types';
import { percent } from './values';

defineProps<SliderIndicatorProps>();

defineSlots<{
  default?(scope: { state: SliderIndicatorState }): unknown;
  element?(scope: ElementSlotProps<SliderIndicatorState>): unknown;
}>();

const slider = injectSlider('Indicator');
const { element, setElement } = useElement<HTMLDivElement>();
const own = useOwnBinding();
// For `edge`, the size on the axis of the first and of the last thumb, after the mount.
const thumbSizes = shallowRef<[first: number, last: number]>();

// CSS has no way to the center of an `edge` thumb without its size.
onMounted(() => {
  watch(
    [
      () => slider.edge && slider.thumbs[0]?.element,
      () => slider.edge && slider.thumbs[slider.state.values.length - 1]?.element,
      () => slider.state.orientation,
    ],
    ([first, last, orientation], _, onCleanup) => {
      thumbSizes.value = undefined;
      // jsdom has no `ResizeObserver`.
      if (!first || !last || typeof ResizeObserver === 'undefined') return;
      const size = (thumb: HTMLElement) =>
        orientation === 'vertical' ? thumb.offsetHeight : thumb.offsetWidth;
      const observer = new ResizeObserver(() => (thumbSizes.value = [size(first), size(last)]));
      observer.observe(first);
      observer.observe(last);
      onCleanup(() => observer.disconnect());
    },
    { immediate: true },
  );
});

const style = computed<CSSProperties>(() => {
  const { values, orientation, min } = slider.state;
  const sizes = thumbSizes.value;
  const range = values.length > 1;
  const [low = min] = values;
  const first = range ? percent(low, slider.state) : 0;
  const last = percent(values.at(-1) ?? min, slider.state);
  // For `edge`, an end that has a thumb is at the center of that thumb.
  const toCentre = (place: number, size: number) => (0.5 - place / 100) * size;
  const startShift = range && sizes ? toCentre(first, sizes[0]) : 0;
  const endShift = sizes ? toCentre(last, sizes[1]) : 0;
  const css = (place: number, shift: number) =>
    shift ? `calc(${place}% + ${shift}px)` : `${place}%`;
  const start = css(first, startShift);
  const length = css(last - first, endShift - startShift);
  return orientation === 'vertical'
    ? { position: 'absolute', width: 'inherit', bottom: start, height: length }
    : { position: 'relative', height: 'inherit', insetInlineStart: start, width: length };
});

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { ...slider.attributes, style: style.value };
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
