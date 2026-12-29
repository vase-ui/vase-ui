<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectAccordionItem } from './part';
import type { AccordionHeaderProps, AccordionHeaderState } from './types';

defineProps<AccordionHeaderProps>();
defineSlots<{
  default?(scope: { state: AccordionHeaderState }): unknown;
  element?(scope: ElementSlotProps<AccordionHeaderState>): unknown;
}>();

const item = injectAccordionItem();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({
  'data-open': item.open ? '' : undefined,
  'data-disabled': item.disabled ? '' : undefined,
});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="item.state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="item.state" />
  </component>
  <h3
    v-else
    :data-open="own(item.open ? '' : undefined)"
    :data-disabled="item.disabled ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="item.state" />
  </h3>
</template>
