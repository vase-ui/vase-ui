<script setup lang="ts" generic="Value = unknown">
import { shallowReactive, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { provideItem, type NavigationMenuItem } from './root';
import type { NavigationMenuItemProps, NavigationMenuItemState } from './types';

const props = defineProps<NavigationMenuItemProps<Value>>();
defineSlots<{
  default?(scope: { state: NavigationMenuItemState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuItemState>): unknown;
}>();

const generatedValue = useId();
const { element, setElement } = useElement<HTMLElement>();
const state: NavigationMenuItemState = {};
const item: NavigationMenuItem = shallowReactive({
  get value() {
    return props.value === undefined ? generatedValue : props.value;
  },
  contentId: null,
});
provideItem(item);

// The part has no attribute of its own.
const ownProps = () => ({});

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" :ref="setElement">
    <slot :state="state" />
  </component>
  <li v-else :ref="setElement">
    <slot :state="state" />
  </li>
</template>
