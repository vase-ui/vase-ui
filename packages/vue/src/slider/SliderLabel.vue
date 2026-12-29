<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import { runLast } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectSlider } from './root';
import type { SliderLabelProps, SliderLabelState } from './types';

const props = defineProps<SliderLabelProps>();
defineSlots<{
  default?(scope: { state: SliderLabelState }): unknown;
  element?(scope: ElementSlotProps<SliderLabelState>): unknown;
}>();

const slider = injectSlider('Label');
const { element, setElement } = useElement<HTMLLabelElement>();
const own = useOwnBinding();
const label = useElementId(element, () => props.id);
onScopeDispose(slider.addLabel(label));
// The label of the input of the first thumb. Before the thumbs, it is the id that the first thumb
// gets with no `id` prop.
const inputId = computed(() => slider.thumbs.find(Boolean)?.id ?? slider.controlId);

// The attributes of the template, for the `element` slot.
function ownProps() {
  return { id: label.ownId, for: inputId.value, ...slider.attributes, onClickCapture };
}

defineExpose({ element });

// The listener of the developer runs first, and can prevent the focus.
function onClickCapture(event: MouseEvent) {
  runLast(event, onClick);
}

// The browser gives the input the focus with no focus ring, and WebKit on macOS gives it no focus
// (`test/measurements/slider.test.ts`, "a click on the label of a clipped range input").
function onClick(event: MouseEvent) {
  if (!event.defaultPrevented) slider.thumbs.find(Boolean)?.input?.focus({ focusVisible: true });
}
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="label.read"
  >
    <slot name="element" :props="merged" :elementRef="setElement" :state="slider.state" />
  </MergedProps>
  <label
    v-else
    :id="label.ownId"
    :for="own(inputId)"
    :data-orientation="slider.attributes['data-orientation']"
    :data-disabled="slider.attributes['data-disabled']"
    :data-valid="slider.attributes['data-valid']"
    :data-invalid="slider.attributes['data-invalid']"
    :data-touched="slider.attributes['data-touched']"
    :data-dirty="slider.attributes['data-dirty']"
    :data-dragging="slider.attributes['data-dragging']"
    :onClickCapture="onClickCapture"
    :ref="setElement"
  >
    <slot :state="slider.state" />
  </label>
</template>
