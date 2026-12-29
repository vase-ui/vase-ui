<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding } from '../common/element';
import { useScrollAreaPart, injectScrollArea } from './root';
import type { ScrollAreaCornerProps } from './types';

defineProps<ScrollAreaCornerProps>();
defineSlots<{
  default?(): unknown;
  element?(scope: {
    props: Record<string, unknown>;
    elementRef: (target: unknown) => void;
  }): unknown;
}>();

const root = injectScrollArea('Corner');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const shown = computed(() => !root.state.cornerHidden);

useScrollAreaPart(() => root.addCorner());

const style = {
  position: 'absolute',
  bottom: 0,
  insetInlineEnd: 0,
  width: 'var(--scroll-area-corner-width)',
  height: 'var(--scroll-area-corner-height)',
} as const;

// The attributes of the template, for `as` and the `element` slot.
const ownProps = () => ({ 'aria-hidden': 'true', style });

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="shown && $slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" />
  </MergedProps>
  <component :is="as" v-else-if="shown && as" v-bind="own(ownProps())" :ref="setElement">
    <slot />
  </component>
  <div v-else-if="shown" :aria-hidden="own('true')" :style="style" :ref="setElement">
    <slot />
  </div>
</template>
