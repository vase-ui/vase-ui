<script setup lang="ts">
import { computed, reactive, toRef, type HTMLAttributes } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePlacement, type PlacementProps } from '../popup/placement';
import { injectToastProvider } from './provider';
import { providePositioner } from './root';
import type { ToastPositionerProps, ToastPositionerState } from './types';

// A prop that the part does not get takes the value of `positionerProps` of the toast. So no prop
// has a Vue default: Vue gives an absent Boolean prop `false`.
const props = withDefaults(defineProps<ToastPositionerProps>(), {
  side: undefined,
  align: undefined,
  sideOffset: undefined,
  alignOffset: undefined,
  anchor: undefined,
  collisionAvoidance: undefined,
  collisionBoundary: undefined,
  collisionPadding: undefined,
  sticky: undefined,
  arrowPadding: undefined,
  positionMethod: undefined,
  disableAnchorTracking: undefined,
});
defineSlots<{
  default?(scope: { state: ToastPositionerState }): unknown;
  element?(scope: ElementSlotProps<ToastPositionerState>): unknown;
}>();

const provider = injectToastProvider('<Toast.Positioner>');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

function given<Key extends keyof PlacementProps>(key: Key): PlacementProps[Key] {
  return props[key] ?? props.toast.positionerProps?.[key];
}

// `positionerProps` can be a plain object that the app changes. A `computed` would keep the old
// value, and `toRef` reads at each access.
const placementProps = reactive({
  side: toRef(() => given('side') ?? 'top'),
  align: toRef(() => given('align') ?? 'center'),
  sideOffset: toRef(() => given('sideOffset') ?? 0),
  alignOffset: toRef(() => given('alignOffset') ?? 0),
  anchor: toRef(() => given('anchor')),
  collisionAvoidance: toRef(() => given('collisionAvoidance')),
  collisionBoundary: toRef(() => given('collisionBoundary') ?? 'clipping-ancestors'),
  collisionPadding: toRef(() => given('collisionPadding') ?? 5),
  sticky: toRef(() => given('sticky') ?? false),
  arrowPadding: toRef(() => given('arrowPadding') ?? 5),
  positionMethod: toRef(() => given('positionMethod') ?? 'absolute'),
  disableAnchorTracking: toRef(() => given('disableAnchorTracking') ?? false),
});
const placement = usePlacement(
  {
    open: true,
    activeTrigger: null,
    removedTrigger: null,
    get popup() {
      return provider.rootElement(props.toast.id);
    },
  },
  placementProps,
  { positioner: element, insets: () => false },
);
providePositioner(placement);

const state = computed<ToastPositionerState>(() => ({
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
}));

function style() {
  const { id, positionerProps } = props.toast;
  return [
    positionerProps?.style,
    placement.style.value,
    { '--toast-index': provider.place(id).index },
  ];
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    class: props.toast.positionerProps?.class,
    style: style(),
    'data-side': state.value.side,
    'data-align': state.value.align,
    'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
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
    :class="toast.positionerProps?.class as HTMLAttributes['class']"
    :style="style()"
    :data-side="own(state.side)"
    :data-align="state.align"
    :data-anchor-hidden="state.anchorHidden ? '' : undefined"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
