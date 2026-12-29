<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { usePlacement } from '../popup/placement';
import { sizeVariables } from '../popup/viewport';
import { lineMiddleware } from './line';
import { injectPortal, injectPreviewCardRoot, providePositioner } from './root';
import type { PreviewCardPositionerProps, PreviewCardPositionerState } from './types';

const props = withDefaults(defineProps<PreviewCardPositionerProps>(), {
  side: 'bottom',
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
  default?(scope: { state: PreviewCardPositionerState }): unknown;
  element?(scope: ElementSlotProps<PreviewCardPositionerState>): unknown;
}>();

const context = injectPreviewCardRoot('Positioner');
injectPortal('Positioner');
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const placement = usePlacement(context.root, props, {
  positioner: element,
  insets: () => !!context.viewport.value,
  inline: lineMiddleware(() => context.line),
});
providePositioner(placement);

const state = computed<PreviewCardPositionerState>(() => ({
  open: context.root.open,
  side: placement.side.value,
  align: placement.align.value,
  anchorHidden: placement.anchorHidden.value,
  instant: context.root.instant as PreviewCardPositionerState['instant'],
}));

function style() {
  return [placement.style.value, sizeVariables('positioner', context.viewport.value?.positioner)];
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
