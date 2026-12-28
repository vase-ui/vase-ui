<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePlacement } from '../popup/placement';
import { sizeVariables } from '../popup/viewport';
import { injectPortal, injectTooltipRoot, providePositioner } from './root';
import type { TooltipPositionerProps, TooltipPositionerState } from './types';

const props = withDefaults(defineProps<TooltipPositionerProps>(), {
  side: 'top',
  align: 'center',
  sideOffset: 0,
  alignOffset: 0,
  anchor: undefined,
  collisionAvoidance: undefined,
  collisionBoundary: 'clipping-ancestors',
  collisionPadding: 5,
  sticky: false,
  arrowPadding: 5,
  positionMethod: 'absolute',
  disableAnchorTracking: false,
});
defineSlots<{
  default?(scope: { state: TooltipPositionerState }): unknown;
  element?(scope: ElementSlotProps<TooltipPositionerState>): unknown;
}>();

const context = injectTooltipRoot('Positioner');
injectPortal('Positioner');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const placement = usePlacement(root, props, {
  positioner: element,
  insets: () => !!context.viewport.value,
  anchor: () => context.cursor.anchor.value,
});
providePositioner(placement);

const state = computed<TooltipPositionerState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
  instant: context.trackCursorAxis === 'none' ? context.instant : 'tracking-cursor',
}));

function style() {
  return [
    placement.style.value,
    sizeVariables('positioner', context.viewport.value?.positioner),
    // A popup that leaves, or that stays closed, takes no pointer from the page.
    context.hoverable && root.open ? undefined : ({ pointerEvents: 'none' } as const),
  ];
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    style: style(),
    'data-side': placement.side.value,
    'data-align': placement.align.value,
    'data-anchor-hidden': placement.anchorHidden.value ? '' : undefined,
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
    :style="style()"
    :data-side="own(placement.side.value)"
    :data-align="placement.align.value"
    :data-anchor-hidden="placement.anchorHidden.value ? '' : undefined"
    :data-instant="state.instant"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
