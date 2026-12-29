<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectSlider } from './root';
import type { SliderLabelProps, SliderLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<SliderLabelProps>();
defineSlots<{
  default?(scope: { state: SliderLabelState }): unknown;
  element?(scope: ElementSlotProps<SliderLabelState>): unknown;
}>();

const slider = injectSlider('Label');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLLabelElement>();
const label = useElementId(element, () => props.id);
onScopeDispose(slider.addLabel(label));
// The label of the input of the first thumb. Before the thumbs, it is the id that the first thumb
// gets with no `id` prop.
const inputId = computed(() => slider.thumbs.find(Boolean)?.id ?? slider.controlId);

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps(
    { id: label.ownId, for: inputId.value, ...slider.attributes },
    attrs,
    // After the listener of the developer, which can prevent the focus.
    { onClick },
  );
}

defineExpose({ element });

// The browser gives the input the focus with no focus ring, and WebKit on macOS gives it no focus
// (`test/measurements/slider.test.ts`, "a click on the label of a clipped range input").
function onClick(event: MouseEvent) {
  if (!event.defaultPrevented) slider.thumbs.find(Boolean)?.input?.focus({ focusVisible: true });
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="slider.state"
  />
  <label
    v-else
    :id="label.ownId"
    :for="inputId"
    :data-orientation="slider.attributes['data-orientation']"
    :data-disabled="slider.attributes['data-disabled']"
    :data-valid="slider.attributes['data-valid']"
    :data-invalid="slider.attributes['data-invalid']"
    :data-touched="slider.attributes['data-touched']"
    :data-dirty="slider.attributes['data-dirty']"
    :data-dragging="slider.attributes['data-dragging']"
    v-bind="attrs"
    :onClick="onClick"
    :ref="setElement"
  >
    <slot :state="slider.state" />
  </label>
</template>
