<script setup lang="ts">
import { computed, mergeProps, reactive, toRef, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { usePlacement, type PlacementProps } from '../popup/placement';
import { injectToastProvider } from './provider';
import { providePositioner } from './root';
import type { ToastPositionerProps, ToastPositionerState } from './types';

defineOptions({ inheritAttrs: false });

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
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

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

function elementProps() {
  const own = props.toast.positionerProps;
  return mergeProps(
    { class: own?.class, style: own?.style },
    {
      style: [placement.style.value, { '--toast-index': provider.place(props.toast.id).index }],
      'data-side': state.value.side,
      'data-align': state.value.align,
      'data-anchor-hidden': state.value.anchorHidden ? '' : undefined,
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
