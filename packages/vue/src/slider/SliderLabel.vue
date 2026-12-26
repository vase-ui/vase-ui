<script setup lang="ts">
import { mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectSlider, stateAttributes } from './root';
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

defineExpose({ element });

function elementProps() {
  return mergeProps(
    {
      id: label.ownId,
      // The label of the input of the first thumb. Before the thumbs, it is the id that the first
      // thumb gets with no `id` prop.
      for: slider.thumbs.find(Boolean)?.id ?? slider.controlId,
      ...stateAttributes(slider.state),
    },
    attrs,
    // After the listener of the developer, which can prevent the focus.
    { onClick },
  );
}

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
  <label v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="slider.state" />
  </label>
</template>
