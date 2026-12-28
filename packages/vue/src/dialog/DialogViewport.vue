<script setup lang="ts">
import { computed, onScopeDispose } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { closedAttributes, closedHidden, keepFocus } from '../popup/portal';
import { injectDialog, injectDialogPortal } from './root';
import type { DialogViewportProps, DialogViewportState } from './types';

defineProps<DialogViewportProps>();
defineSlots<{
  default?(scope: { state: DialogViewportState }): unknown;
  element?(scope: ElementSlotProps<DialogViewportState>): unknown;
}>();

const context = injectDialog('Viewport');
injectDialogPortal('Viewport', context);
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const state = computed<DialogViewportState>(() => ({
  open: root.open,
  nested: context.nested,
  nestedDialogOpen: context.dialogsAbove > 0,
}));

// The viewport is in the layer of its dialog, so a modal dialog does not hide it from itself.
onScopeDispose(root.addPortalElement(() => element.value));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'presentation',
    // While the popup leaves, a press reaches the page and Tab does not reach the popup.
    ...closedAttributes(root),
    'data-nested': context.nested ? '' : undefined,
    'data-nested-dialog-open': state.value.nestedDialogOpen ? '' : undefined,
    onMousedown: keepFocus,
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
    :role="own('presentation')"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :data-nested="context.nested ? '' : undefined"
    :data-nested-dialog-open="state.nestedDialogOpen ? '' : undefined"
    :onMousedown="keepFocus"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
