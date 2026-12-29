<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectCollapsible } from './part';
import { useCollapsibleTrigger } from './trigger';
import type { CollapsibleTriggerProps, CollapsibleTriggerState } from './types';

const props = withDefaults(defineProps<CollapsibleTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: CollapsibleTriggerState }): unknown;
  element?(scope: ElementSlotProps<CollapsibleTriggerState>): unknown;
}>();

const collapsible = injectCollapsible();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const trigger = useCollapsibleTrigger(collapsible, {
  element,
  disabled: () => props.disabled,
  as: () => props.as,
});
const { disabled: isDisabled, ownProps } = trigger;
const state = computed<CollapsibleTriggerState>(() => ({
  open: collapsible.open,
  disabled: isDisabled.value,
}));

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
    :disabled="isDisabled"
    :type="own('button')"
    :aria-expanded="trigger.expanded()"
    :aria-controls="trigger.controls()"
    :onClick="trigger.onClick"
    :onMousedown="trigger.stopWhileDisabled"
    :onMouseup="trigger.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
