<script setup lang="ts">
import { computed, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { closedAttributes, closedHidden, keepFocus, usePopupPart } from '../popup/portal';
import { injectDialog, injectDialogPortal } from './root';
import type { DialogBackdropProps, DialogBackdropState } from './types';

const props = withDefaults(defineProps<DialogBackdropProps>(), { forceRender: false });
defineSlots<{
  default?(scope: { state: DialogBackdropState }): unknown;
  element?(scope: ElementSlotProps<DialogBackdropState>): unknown;
}>();

const context = injectDialog('Backdrop');
injectDialogPortal('Backdrop', context);
const { root } = context;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
// While another dialog is under it, the backdrop of a nested dialog would darken the page twice.
const rendered = computed(() => props.forceRender || !context.nested);
const state = computed<DialogBackdropState>(() => ({ open: root.open }));

watch(element, (backdrop, _, onCleanup) => {
  if (backdrop) onCleanup(context.addBackdrop());
});

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return { role: 'presentation', ...closedAttributes(root), onMousedown: keepFocus };
}

defineExpose({ element });
</script>

<!-- The part hides its own element with `v-show`, and the portal removes it after the leave. The
`element` slot renders while the popup is open: a fragment takes no `<Transition>`. -->
<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" :ownProps="ownProps">
    <slot
      v-if="rendered && (root.open || root.keepMounted)"
      name="element"
      :props="merged"
      :elementRef="setElement"
      :state="state"
    />
  </MergedProps>
  <component
    :is="as"
    v-else-if="rendered && as"
    v-show="shown"
    v-bind="own(ownProps())"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </component>
  <div
    v-else-if="rendered && !as"
    v-show="shown"
    :role="own('presentation')"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :onMousedown="keepFocus"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
