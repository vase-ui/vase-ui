<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { sameIdentity } from '../common/values';
import { injectItem, injectNavigationMenuRoot } from './root';
import type { NavigationMenuIconProps, NavigationMenuIconState } from './types';

defineProps<NavigationMenuIconProps>();
defineSlots<{
  default?(scope: { state: NavigationMenuIconState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuIconState>): unknown;
}>();

const root = injectNavigationMenuRoot('Icon');
const item = injectItem('Icon');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const state = computed<NavigationMenuIconState>(() => ({
  open: root.value != null && sameIdentity(root.value, item.value),
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { 'aria-hidden': 'true', 'data-popup-open': state.value.open ? '' : undefined };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state">▼</slot>
  </component>
  <span
    v-else
    :aria-hidden="own('true')"
    :data-popup-open="state.open ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state">▼</slot>
  </span>
</template>
