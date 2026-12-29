<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import { useCollapsibleTrigger } from '../collapsible/trigger';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { injectAccordionItem } from './part';
import type { AccordionTriggerProps, AccordionTriggerState } from './types';

const props = withDefaults(defineProps<AccordionTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: AccordionTriggerState }): unknown;
  element?(scope: ElementSlotProps<AccordionTriggerState>): unknown;
}>();

const item = injectAccordionItem();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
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

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ ...trigger.ownProps(), id: ids.ownId });

defineExpose({ element });
</script>

<template>
  <MergedProps
    v-if="$slots.element"
    v-slot="{ props: merged }"
    :ownProps="ownProps"
    @vue:updated="ids.read"
  >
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
    :id="ids.ownId"
    :onClick="trigger.onClick"
    :onMousedown="trigger.stopWhileDisabled"
    :onMouseup="trigger.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
