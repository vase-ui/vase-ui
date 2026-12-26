<script setup lang="ts">
import { computed, onScopeDispose, useAttrs } from 'vue';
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
const { disabled: isDisabled, elementProps: triggerProps } = useCollapsibleTrigger(item, {
  element,
  disabled: () => props.disabled,
  as: () => props.as,
});
const state = computed<AccordionTriggerState>(() => ({
  ...item.state,
  disabled: isDisabled.value,
}));
onScopeDispose(item.addTrigger(ids));

defineExpose({ element });

function elementProps() {
  return triggerProps({ id: ids.ownId }, attrs);
}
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
  <button v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </button>
</template>
