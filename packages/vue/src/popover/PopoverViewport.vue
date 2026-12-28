<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePopupViewport } from '../popup/viewport';
import { injectPopoverRoot } from './root';
import type { PopoverViewportProps, PopoverViewportState } from './types';

defineProps<PopoverViewportProps>();
defineSlots<{
  /** Give the content the `triggerId` as its `key` in a `<Transition>`, so that it leaves and enters at a move. */
  default?(scope: { state: PopoverViewportState; triggerId: string | null }): unknown;
  element?(scope: ElementSlotProps<PopoverViewportState>): unknown;
}>();

const context = injectPopoverRoot('Viewport');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const sizes = usePopupViewport(root, context.viewport, { triggerChange: true });

const state = computed<PopoverViewportState>(() => ({
  activationDirection: sizes.direction,
  transitioning: sizes.transitioning,
  instant: root.instant,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { 'data-activation-direction': sizes.direction, 'data-instant': root.instant };
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" :triggerId="root.activeTriggerId" />
  </component>
  <div
    v-else
    :data-activation-direction="sizes.direction"
    :data-instant="own(root.instant)"
    :ref="setElement"
  >
    <slot :state="state" :triggerId="root.activeTriggerId" />
  </div>
</template>
