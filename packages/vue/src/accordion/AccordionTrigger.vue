<script setup lang="ts">
import { computed, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useCollapsibleTrigger } from '../collapsible/trigger';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectAccordionItem } from './part';
import type { AccordionTriggerProps, AccordionTriggerState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<AccordionTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: AccordionTriggerState }): unknown;
  element?(scope: ElementSlotProps<AccordionTriggerState>): unknown;
}>();

const item = injectAccordionItem();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const ids = useElementId(element, () => props.id);
const trigger = useCollapsibleTrigger(item, {
  element,
  disabled: () => props.disabled,
  as: () => props.as,
});
const { disabled: isDisabled } = trigger;
const state = computed<AccordionTriggerState>(() => ({
  ...item.state,
  disabled: isDisabled.value,
}));
onScopeDispose(item.addTrigger(ids));

// The attributes of the template with those of the developer, for `as` and the `element` slot.
const elementProps = () => mergeProps(trigger.ownProps(), { id: ids.ownId }, attrs);

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <button
    v-else
    :disabled="isDisabled"
    type="button"
    :aria-expanded="trigger.expanded()"
    :aria-controls="trigger.controls()"
    :id="ids.ownId"
    :onClick="trigger.onClick"
    :onMousedown="trigger.stopWhileDisabled"
    :onMouseup="trigger.stopWhileDisabled"
    v-bind="attrs"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
