<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../element';
import PopoverPositioner from '../../popover/PopoverPositioner.vue';
import { usePickerPart } from './popup';
import { injectPicker } from './root';
import type { PickerPositionerProps, PickerPositionerState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PickerPositionerProps>(), {
  anchor: undefined,
  align: 'start',
});
defineSlots<{
  default?(scope: { state: PickerPositionerState }): unknown;
  element?(scope: ElementSlotProps<PickerPositionerState>): unknown;
}>();

const picker = injectPicker('Positioner');
const attrs = useAttrs();
const part = usePickerPart();

function positionerProps() {
  return mergeProps(attrs, { anchor: props.anchor ?? picker.anchor, align: props.align });
}

defineExpose({ element: part.element });
</script>

<template>
  <PopoverPositioner v-if="$slots.element" :ref="part.setPart" v-bind="positionerProps()">
    <template #element="scope">
      <slot name="element" v-bind="scope" />
    </template>
  </PopoverPositioner>
  <PopoverPositioner v-else :ref="part.setPart" v-bind="positionerProps()">
    <template #default="{ state }">
      <slot :state="state" />
    </template>
  </PopoverPositioner>
</template>
