<script setup lang="ts">
import { computed, inject } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { providerKey } from './root';
import type { DrawerIndentBackgroundProps, DrawerIndentBackgroundState } from './types';

defineProps<DrawerIndentBackgroundProps>();
defineSlots<{
  default?(scope: { state: DrawerIndentBackgroundState }): unknown;
  element?(scope: ElementSlotProps<DrawerIndentBackgroundState>): unknown;
}>();

const provider = inject(providerKey, null);
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<DrawerIndentBackgroundState>(() => ({ active: !!provider?.active }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { 'data-active': state.value.active ? '' : undefined };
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
  <div v-else :data-active="own(state.active ? '' : undefined)" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
