<script setup lang="ts">
import { computed, provide, shallowReactive, useId } from 'vue';
import type { CollapsiblePanelEntry } from '../collapsible/part';
import { createChangeEventDetails } from '../common/changeEventDetails';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { register } from '../common/registry';
import { sameIdentity } from '../common/values';
import { injectAccordionRoot } from './item';
import { accordionItemKey, type AccordionTriggerEntry } from './part';
import type { AccordionItemEmits, AccordionItemProps, AccordionItemState } from './types';

const props = withDefaults(defineProps<AccordionItemProps>(), {
  value: undefined,
  disabled: false,
});
const emit = defineEmits<AccordionItemEmits>();
defineSlots<{
  default?(scope: { state: AccordionItemState }): unknown;
  element?(scope: ElementSlotProps<AccordionItemState>): unknown;
}>();

const root = injectAccordionRoot();
const generatedValue = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const itemValue = computed(() => props.value ?? generatedValue);
const state = computed<AccordionItemState>(() => ({
  value: root.value,
  open: root.value.some((entry) => sameIdentity(entry, itemValue.value)),
  disabled: props.disabled || root.disabled,
}));
const panels = shallowReactive<CollapsiblePanelEntry[]>([]);
const triggers = shallowReactive<AccordionTriggerEntry[]>([]);

provide(accordionItemKey, {
  get state() {
    return state.value;
  },
  get open() {
    return state.value.open;
  },
  get disabled() {
    return state.value.disabled;
  },
  get panelId() {
    return panels[0]?.id;
  },
  get triggerId() {
    return triggers[0]?.id;
  },
  get keepMounted() {
    return root.keepMounted;
  },
  get hiddenUntilFound() {
    return root.hiddenUntilFound;
  },
  request(open, reason, event) {
    const details = createChangeEventDetails(reason, event);
    emit('openChange', open, details);
    if (!details.isCanceled) root.change(itemValue.value, open, details);
  },
  addPanel: (panel) => register(panels, panel),
  addTrigger: (trigger) => register(triggers, trigger),
});

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  'data-open': state.value.open ? '' : undefined,
  'data-disabled': state.value.disabled ? '' : undefined,
});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :data-open="own(state.open ? '' : undefined)"
    :data-disabled="state.disabled ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
