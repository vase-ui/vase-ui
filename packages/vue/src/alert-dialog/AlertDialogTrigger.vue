<script setup lang="ts" generic="Payload = unknown">
import { useDialogTrigger } from '../dialog/root';
import type { ElementSlotProps } from '../common/element';
import MergedProps from '../common/MergedProps.vue';
import type { AlertDialogTriggerProps, AlertDialogTriggerState } from './types';

const props = withDefaults(defineProps<AlertDialogTriggerProps<Payload>>(), { disabled: false });
defineSlots<{
  default?(scope: { state: AlertDialogTriggerState }): unknown;
  element?(scope: ElementSlotProps<AlertDialogTriggerState>): unknown;
}>();

const { element, setElement, own, elementId, trigger, state, onKeydown, ownProps } =
  useDialogTrigger('AlertDialog', props);

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <button
    v-else
    :id="elementId"
    :type="trigger.type"
    :disabled="state.disabled"
    :aria-haspopup="own('dialog')"
    :aria-expanded="state.open ? 'true' : 'false'"
    :aria-controls="trigger.popupId()"
    :onClick="trigger.onClick"
    :onMousedown="trigger.button.stopWhileDisabled"
    :onMouseup="trigger.button.stopWhileDisabled"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
