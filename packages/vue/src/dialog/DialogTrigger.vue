<script setup lang="ts" generic="Payload = unknown">
import type { ElementSlotProps } from '../common/element';
import MergedProps from '../common/MergedProps.vue';
import { useDialogTrigger } from './root';
import type { DialogTriggerProps, DialogTriggerState } from './types';

const props = withDefaults(defineProps<DialogTriggerProps<Payload>>(), { disabled: false });
defineSlots<{
  default?(scope: { state: DialogTriggerState }): unknown;
  element?(scope: ElementSlotProps<DialogTriggerState>): unknown;
}>();

const { element, setElement, own, elementId, trigger, state, onKeydown, ownProps } =
  useDialogTrigger('Dialog', props);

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
