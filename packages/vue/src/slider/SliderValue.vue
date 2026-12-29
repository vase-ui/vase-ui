<script setup lang="ts">
import { computed } from 'vue';
import type { OutputHTMLAttributes } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectSlider } from './root';
import type { SliderValueState } from './types';

// The part takes the attributes of its element.
interface Attributes extends /* @vue-ignore */ OutputHTMLAttributes {}

defineProps<Attributes>();

defineSlots<{
  default?(scope: {
    state: SliderValueState;
    values: readonly number[];
    formattedValues: readonly string[];
  }): unknown;
  element?(
    scope: ElementSlotProps<SliderValueState> & {
      values: readonly number[];
      formattedValues: readonly string[];
    },
  ): unknown;
}>();

const slider = injectSlider('Value');
const { element, setElement } = useElement<HTMLOutputElement>();
const own = useOwnBinding();
const formattedValues = computed(() => slider.state.values.map((value) => slider.text(value)));
const inputIds = computed(
  () => slider.thumbs.flatMap((thumb) => (thumb ? [thumb.id] : [])).join(' ') || undefined,
);

// The attributes of the template, for a default slot and the `element` slot.
function ownProps() {
  // A drag changes the value at each move, so the output announces nothing. A server and a browser
  // can write a number in other ways.
  return {
    'aria-live': 'off' as const,
    for: inputIds.value,
    'data-allow-mismatch': 'text',
    ...slider.attributes,
  };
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
      :state="slider.state"
      :values="slider.state.values"
      :formattedValues="formattedValues"
    />
  </MergedProps>
  <output v-else-if="$slots.default" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="slider.state" :values="slider.state.values" :formattedValues="formattedValues">{{
      formattedValues.join(' – ')
    }}</slot>
  </output>
  <output
    v-else
    :aria-live="own('off')"
    :for="inputIds"
    :data-allow-mismatch="own('text')"
    :data-orientation="slider.attributes['data-orientation']"
    :data-disabled="slider.attributes['data-disabled']"
    :data-valid="slider.attributes['data-valid']"
    :data-invalid="slider.attributes['data-invalid']"
    :data-touched="slider.attributes['data-touched']"
    :data-dirty="slider.attributes['data-dirty']"
    :data-dragging="slider.attributes['data-dragging']"
    :ref="setElement"
  >
    {{ formattedValues.join(' – ') }}
  </output>
</template>
