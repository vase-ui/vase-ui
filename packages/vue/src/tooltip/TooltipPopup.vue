<script setup lang="ts">
import { computed } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { sizeVariables, usePopupEdge } from '../popup/viewport';
import { injectPositioner, injectTooltipRoot } from './root';
import type { TooltipPopupProps, TooltipPopupState } from './types';

defineProps<TooltipPopupProps>();
defineSlots<{
  default?(scope: { state: TooltipPopupState }): unknown;
  element?(scope: ElementSlotProps<TooltipPopupState>): unknown;
}>();

const context = injectTooltipRoot('Popup');
const placement = injectPositioner('Popup');
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
const state = computed<TooltipPopupState>(() => ({
  open: root.open,
  side: placement.side.value,
  align: placement.align.value,
  instant: context.instant,
}));

usePopupElement(root, element);

usePopupEdge(
  () => element.value,
  () => placement.physicalSide.value,
  () => context.viewport.value?.positioner,
);

// A press on the text of the popup keeps the focus in the tooltip
// (test/measurements/tooltip.test.ts).
const tabindex = -1;
const style = () => sizeVariables('popup', context.viewport.value?.popup);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    tabindex,
    'data-side': placement.side.value,
    'data-align': placement.align.value,
    'data-instant': context.instant,
    ...closedAttributes(root),
    style: style(),
  };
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
    :tabindex="own(tabindex)"
    :data-side="placement.side.value"
    :data-align="placement.align.value"
    :data-instant="context.instant"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style()"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
