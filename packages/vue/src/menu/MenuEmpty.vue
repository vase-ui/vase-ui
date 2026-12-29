<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useLiveRegionReady } from '../common/liveRegion';
import { injectFilter } from './filter';
import { injectMenu } from './root';
import type { MenuEmptyProps, MenuEmptyState } from './types';

defineProps<MenuEmptyProps>();
defineSlots<{
  default?(scope: { state: MenuEmptyState }): unknown;
  element?(scope: ElementSlotProps<MenuEmptyState>): unknown;
}>();

const filter = injectFilter(injectMenu('Empty'), 'Empty');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const state = computed<MenuEmptyState>(() => ({}));
const ready = useLiveRegionReady();
const empty = computed(() => ready.value && filter.shown === 0);

// Vapor writes a literal in a template only once. A value of an object comes back when the developer
// removes theirs.
const liveRegion = { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } as const;

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => liveRegion;

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot v-if="empty" :state="state" />
  </component>
  <div
    v-else
    :role="own(liveRegion.role)"
    :aria-live="liveRegion['aria-live']"
    :aria-atomic="liveRegion['aria-atomic']"
    :ref="setElement"
  >
    <slot v-if="empty" :state="state" />
  </div>
</template>
