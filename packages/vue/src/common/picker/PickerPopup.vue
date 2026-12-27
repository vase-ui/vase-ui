<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import type { ElementSlotProps } from '../element';
import PopoverPopup from '../../popover/PopoverPopup.vue';
import type { PopoverPopupState } from '../../popover/types';
import { usePickerPart, usePopupFocusTargets } from './popup';
import { injectPicker } from './root';
import type { PickerPopupProps } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<PickerPopupProps>(), { initialFocus: undefined });
defineSlots<{
  default?(scope: { state: PopoverPopupState }): unknown;
  element?(scope: ElementSlotProps<PopoverPopupState>): unknown;
}>();

const picker = injectPicker('Popup');
const attrs = useAttrs();
const part = usePickerPart();
const focusTarget = usePopupFocusTargets(picker, () => props.initialFocus, part.element);

function popupProps() {
  return mergeProps(attrs, { initialFocus: focusTarget });
}

defineExpose({ element: part.element });
</script>

<template>
  <PopoverPopup v-if="$slots.element" :ref="part.setPart" v-bind="popupProps()">
    <template #element="scope">
      <slot name="element" v-bind="scope" />
    </template>
  </PopoverPopup>
  <PopoverPopup v-else :ref="part.setPart" v-bind="popupProps()">
    <template #default="{ state }">
      <slot :state="state" />
    </template>
  </PopoverPopup>
</template>
