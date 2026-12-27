<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../element';
import PopoverTrigger from '../../popover/PopoverTrigger.vue';
import type { PopoverTriggerState } from '../../popover/types';
import { usePickerTrigger } from './popup';
import { injectPicker } from './root';
import type { PickerTriggerProps } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PickerTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: PopoverTriggerState; text: string | undefined }): unknown;
  element?(scope: ElementSlotProps<PopoverTriggerState> & { text: string | undefined }): unknown;
}>();

const picker = injectPicker('Trigger');
const attrs = useAttrs();
const trigger = usePickerTrigger(picker, () => props.disabled);

function triggerProps() {
  return mergeProps(attrs, trigger.owned());
}

defineExpose({ element: trigger.element });
</script>

<template>
  <PopoverTrigger v-if="$slots.element" :ref="trigger.setTrigger" v-bind="triggerProps()">
    <template #element="scope">
      <slot name="element" v-bind="scope" :text="picker.text" />
    </template>
  </PopoverTrigger>
  <PopoverTrigger v-else :ref="trigger.setTrigger" v-bind="triggerProps()">
    <template #default="{ state }">
      <slot :state="state" :text="picker.text" />
    </template>
  </PopoverTrigger>
</template>
