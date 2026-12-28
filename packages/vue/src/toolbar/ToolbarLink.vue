<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectToolbar, useToolbarItem } from './item';
import type { ToolbarLinkProps, ToolbarLinkState } from './types';

defineProps<ToolbarLinkProps>();
defineSlots<{
  default?(scope: { state: ToolbarLinkState }): unknown;
  element?(scope: ElementSlotProps<ToolbarLinkState>): unknown;
}>();

const toolbar = injectToolbar();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
// A link has no disabled state, also in a disabled toolbar.
const tabindex = useToolbarItem(toolbar, element, { disabled: () => false, focusable: () => true });
const state = computed<ToolbarLinkState>(() => ({ orientation: toolbar.orientation }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { tabindex: tabindex.value, 'data-orientation': toolbar.orientation };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <a v-else :tabindex="own(tabindex)" :data-orientation="toolbar.orientation" :ref="setElement">
    <slot :state="state" />
  </a>
</template>
