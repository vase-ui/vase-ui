<script setup lang="ts">
import { computed, inject } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { providerKey } from './root';
import { useSwipeStyle } from './swipeStyle';
import type { DrawerIndentProps, DrawerIndentState } from './types';

defineProps<DrawerIndentProps>();
defineSlots<{
  default?(scope: { state: DrawerIndentState }): unknown;
  element?(scope: ElementSlotProps<DrawerIndentState>): unknown;
}>();

const provider = inject(providerKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<DrawerIndentState>(() => ({ active: !!provider?.active }));

const swipeStyle = useSwipeStyle(element, () => {
  const height = provider?.height ?? 0;
  return {
    '--drawer-swipe-progress': provider?.progress ?? 0,
    '--drawer-height': height > 0 ? `${height}px` : undefined,
  };
});

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { 'data-active': state.value.active ? '' : undefined, style: swipeStyle() };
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
  <div
    v-else
    :data-active="own(state.active ? '' : undefined)"
    :style="swipeStyle()"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
