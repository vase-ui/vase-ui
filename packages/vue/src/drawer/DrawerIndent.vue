<script setup lang="ts">
import { computed, inject, mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { providerKey } from './root';
import { useSwipeStyle } from './swipeStyle';
import type { DrawerIndentProps, DrawerIndentState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<DrawerIndentProps>();
defineSlots<{
  default?(scope: { state: DrawerIndentState }): unknown;
  element?(scope: ElementSlotProps<DrawerIndentState>): unknown;
}>();

const provider = inject(providerKey, null);
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const state = computed<DrawerIndentState>(() => ({ active: !!provider?.active }));

const swipeStyle = useSwipeStyle(element, () => {
  const height = provider?.height ?? 0;
  return {
    '--drawer-swipe-progress': provider?.progress ?? 0,
    '--drawer-height': height > 0 ? `${height}px` : undefined,
  };
});

function elementProps() {
  return mergeProps(
    { 'data-active': state.value.active ? '' : undefined, style: swipeStyle() },
    attrs,
  );
}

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
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
