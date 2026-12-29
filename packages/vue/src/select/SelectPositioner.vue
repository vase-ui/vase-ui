<script setup lang="ts">
import { computed, provide, reactive, toRefs } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePositioner, usePlacement } from '../popup/placement';
import { useItemAlignment } from './alignment';
import { injectPortal, injectSelectRoot, selectPositionerKey } from './root';
import type { SelectPositionerProps, SelectPositionerState } from './types';

const props = withDefaults(defineProps<SelectPositionerProps>(), {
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
  alignItemWithTrigger: true,
});
defineSlots<{
  default?(scope: { state: SelectPositionerState }): unknown;
  element?(scope: ElementSlotProps<SelectPositionerState>): unknown;
}>();

const context = injectSelectRoot('Positioner');
injectPortal('Positioner');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const placement = usePlacement(
  root,
  // The popup that covers the trigger stays at its place.
  reactive({
    ...toRefs(props),
    disableAnchorTracking: computed(() => props.disableAnchorTracking || alignment.aligned.value),
  }),
  { positioner: element, insets: () => false, place: () => alignment.place.value },
);
const alignment = useItemAlignment(context, {
  enabled: () => props.alignItemWithTrigger,
  popupShown: () => context.popupShown.value,
  anchored: () => placement.anchored.value,
});
const placedSide = computed(() => (alignment.aligned.value ? 'none' : placement.side.value));
usePositioner(
  context,
  element,
  computed(() => placement.placed.value && alignment.ready.value),
  placedSide,
);
provide(selectPositionerKey, {
  side: placedSide,
  align: placement.align,
  arrow: placement.arrow,
  onScroll: alignment.onScroll,
});

const state = computed<SelectPositionerState>(() => ({
  open: root.open,
  side: placedSide.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
  instant: root.instant as SelectPositionerState['instant'],
}));

// A closed positioner keeps its place for the leave of the popup, and takes no pointer.
function style() {
  return [placement.style.value, root.open ? undefined : { pointerEvents: 'none' as const }];
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    style: style(),
    'data-side': state.value.side,
    'data-align': state.value.align,
    'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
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
    :data-side="own(state.side)"
    :data-align="state.align"
    :data-anchor-hidden="state.anchorHidden ? '' : undefined"
    :data-instant="state.instant"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
