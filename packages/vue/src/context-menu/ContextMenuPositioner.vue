<script setup lang="ts">
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { useMenuPositioner } from '../menu/positioner';
import type { ContextMenuPositionerProps, ContextMenuPositionerState } from './types';

// A prop with no value takes the default of the place of the menu: the pointer for a context menu,
// and the inline end of its trigger for a submenu.
const props = withDefaults(defineProps<ContextMenuPositionerProps>(), {
  side: undefined,
  align: undefined,
  sideOffset: undefined,
  alignOffset: undefined,
  anchor: undefined,
  collisionAvoidance: undefined,
  collisionBoundary: 'clipping-ancestors',
  collisionPadding: 5,
  sticky: false,
  arrowPadding: undefined,
  disableAnchorTracking: false,
});
defineSlots<{
  default?(scope: { state: ContextMenuPositionerState }): unknown;
  element?(scope: ElementSlotProps<ContextMenuPositionerState>): unknown;
}>();

const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const { state, style, ownProps } = useMenuPositioner(props, element);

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
    :data-nested="state.nested ? '' : undefined"
    :data-instant="state.instant"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
