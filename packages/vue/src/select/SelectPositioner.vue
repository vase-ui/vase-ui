<script setup lang="ts">
import { computed, mergeProps, provide, reactive, toRefs, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { usePositioner, usePlacement } from '../popup/placement';
import { useItemAlignment } from './alignment';
import { injectPortal, injectSelectRoot, selectPositionerKey } from './root';
import type { SelectPositionerProps, SelectPositionerState } from './types';

defineOptions({ inheritAttrs: false });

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
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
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

function elementProps() {
  return mergeProps(
    {
      // A closed positioner keeps its place for the leave of the popup, and takes no pointer.
      style: [placement.style.value, root.open ? undefined : { pointerEvents: 'none' }],
      'data-side': state.value.side,
      'data-align': state.value.align,
      'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
      'data-instant': state.value.instant,
    },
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
