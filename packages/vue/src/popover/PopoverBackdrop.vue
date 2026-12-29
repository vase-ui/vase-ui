<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { backdropAttributes, backdropStyle, closedHidden, usePopupPart } from '../popup/portal';
import { injectPopoverRoot, injectPortal } from './root';
import type { PopoverBackdropProps, PopoverBackdropState } from './types';

defineProps<PopoverBackdropProps>();
defineSlots<{
  default?(scope: { state: PopoverBackdropState }): unknown;
  element?(scope: ElementSlotProps<PopoverBackdropState>): unknown;
}>();

const context = injectPopoverRoot('Backdrop');
injectPortal('Backdrop');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
const state = computed<PopoverBackdropState>(() => ({ open: root.open }));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return backdropAttributes(root, context.hoverOpen);
}

defineExpose({ element });
</script>

<!-- A fragment takes no `v-show`, so the `element` slot renders only while the popup is open. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      v-if="root.open || root.keepMounted"
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="state"
    />
  </MergedProps>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="own(ownProps())" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </component>
  <div
    v-else
    v-show="shown"
    :role="own('presentation')"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="backdropStyle(context.hoverOpen)"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
