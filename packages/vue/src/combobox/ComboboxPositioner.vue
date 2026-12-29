<script setup lang="ts">
import { computed, provide } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePositioner, usePlacement } from '../popup/placement';
import { injectComboboxRoot, injectPortal, positionerKey } from './root';
import type { ComboboxPositionerProps, ComboboxPositionerState } from './types';

const props = withDefaults(defineProps<ComboboxPositionerProps>(), {
  side: 'bottom',
  align: 'center',
  sideOffset: 0,
  alignOffset: 0,
  anchor: undefined,
  collisionAvoidance: () => ({ fallbackAxisSide: 'none' }),
  collisionBoundary: 'clipping-ancestors',
  collisionPadding: 5,
  sticky: false,
  arrowPadding: 5,
  positionMethod: 'absolute',
  disableAnchorTracking: false,
});
defineSlots<{
  default?(scope: { state: ComboboxPositionerState }): unknown;
  element?(scope: ElementSlotProps<ComboboxPositionerState>): unknown;
}>();

const context = injectComboboxRoot('Positioner');
injectPortal(context, 'Positioner');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const placement = usePlacement(context.root, props, {
  positioner: element,
  // The default anchor is the control, or the group around the input.
  anchor: () => context.anchor ?? undefined,
  insets: () => false,
  // A filter that makes the popup smaller does not flip it back.
  lazyFlip: () => true,
});
usePositioner(context, element, placement.placed, placement.side);
provide(positionerKey, placement);

const state = computed<ComboboxPositionerState>(() => ({
  open: context.root.open,
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
  empty: context.empty,
  instant: context.root.instant as ComboboxPositionerState['instant'],
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    style: placement.style.value,
    'data-side': state.value.side,
    'data-align': state.value.align,
    'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
    'data-empty': state.value.empty ? '' : undefined,
    'data-instant': state.value.instant,
  };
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
    :style="placement.style.value"
    :data-side="own(state.side)"
    :data-align="state.align"
    :data-anchor-hidden="state.anchorHidden ? '' : undefined"
    :data-empty="state.empty ? '' : undefined"
    :data-instant="state.instant"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
