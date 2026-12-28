<script setup lang="ts">
import { computed, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { injectDialogPortal } from '../dialog/root';
import { closedAttributes, closedHidden, keepFocus, usePopupPart } from '../popup/portal';
import { injectDrawer } from './root';
import type { DrawerBackdropProps, DrawerBackdropState } from './types';

const props = withDefaults(defineProps<DrawerBackdropProps>(), { forceRender: false });
defineSlots<{
  default?(scope: { state: DrawerBackdropState }): unknown;
  element?(scope: ElementSlotProps<DrawerBackdropState>): unknown;
}>();

const drawer = injectDrawer('Backdrop');
const { dialog } = drawer;
injectDialogPortal('Backdrop', dialog, 'Drawer');
const { root } = dialog;
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();

const { entered, shown } = usePopupPart(root, element);
// While another drawer is under it, the backdrop of a nested drawer would darken the page twice.
const rendered = computed(() => props.forceRender || !dialog.nested);
const state = computed<DrawerBackdropState>(() => ({ open: root.open }));

watch(element, (backdrop, _, onCleanup) => {
  drawer.setBackdrop(backdrop);
  if (backdrop) onCleanup(dialog.addBackdrop());
});

function style() {
  const held = drawer.leaving;
  const progress = held ? held.progress : drawer.progress;
  const height = progress > 0 ? (held ? held.height : drawer.frontmostHeight) : 0;
  return {
    '--drawer-swipe-progress': progress,
    '--drawer-swipe-strength': held ? held.strength : 1,
    '--drawer-height': height > 0 ? `${height}px` : undefined,
  };
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    role: 'presentation',
    ...closedAttributes(root),
    'data-swiping': drawer.swiping ? '' : undefined,
    style: style(),
    onMousedown: keepFocus,
  };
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
    :data-swiping="drawer.swiping ? '' : undefined"
    :style="style()"
    :onMousedown="keepFocus"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
