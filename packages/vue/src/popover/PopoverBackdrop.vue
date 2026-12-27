<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { backdropAttributes, usePopupPart } from '../popup/portal';
import { injectPopoverRoot, injectPortal } from './root';
import type { PopoverBackdropProps, PopoverBackdropState } from './types';

defineOptions({ inheritAttrs: false });

defineProps<PopoverBackdropProps>();
defineSlots<{
  default?(scope: { state: PopoverBackdropState }): unknown;
  element?(scope: ElementSlotProps<PopoverBackdropState>): unknown;
}>();

const context = injectPopoverRoot('Backdrop');
injectPortal('Backdrop');
const { root } = context;
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown } = usePopupPart(root, element);
const state = computed<PopoverBackdropState>(() => ({ open: root.open }));

function elementProps() {
  return mergeProps(backdropAttributes(root, context.hoverOpen), attrs);
}

defineExpose({ element });
</script>

<!-- A fragment takes no `v-show`, so the `element` slot renders only while the popup is open. -->
<template>
  <template v-if="$slots.element">
    <slot
      v-if="root.open || root.keepMounted"
      name="element"
      :props="elementProps()"
      :elementRef="setElement"
      :state="state"
    />
  </template>
  <component :is="as" v-else-if="as" v-show="shown" v-bind="elementProps()" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </component>
  <div v-else v-show="shown" v-bind="elementProps()" :ref="setElement">
    <slot v-if="entered" :state="state" />
  </div>
</template>
