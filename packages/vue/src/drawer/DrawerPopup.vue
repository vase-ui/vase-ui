<script setup lang="ts">
import { computed, inject, mergeProps, nextTick, useAttrs, useId, watch } from 'vue';
import { createError } from '../common/createError';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { withGivenLabels } from '../common/name';
import { observeResize } from '../common/observeResize';
import { injectDialogPortal } from '../dialog/root';
import { closedAttributes, closedHidden, usePopupPart } from '../popup/portal';
import { usePopupElement } from '../popup/root';
import { injectDrawer, viewportKey } from './root';
import { useSwipeStyle } from './swipeStyle';
import type { DrawerPopupProps, DrawerPopupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DrawerPopupProps>(), {
  initialFocus: undefined,
  finalFocus: undefined,
});
defineSlots<{
  default?(scope: { state: DrawerPopupState }): unknown;
  element?(scope: ElementSlotProps<DrawerPopupState>): unknown;
}>();

const drawer = injectDrawer('Popup');
const { dialog } = drawer;
injectDialogPortal('Popup', dialog, 'Drawer');
if (!inject(viewportKey, false)) {
  throw createError(27);
}
const { root } = dialog;
const attrs = useAttrs();
const generatedId = useId();
const elementId = () => givenId(props.id) ?? generatedId;
const { element, setElement } = useElement<HTMLElement>();

const { entered, shown } = usePopupPart(root, element);
const state = computed<DrawerPopupState>(() => ({
  open: root.open,
  expanded: drawer.leaving ? drawer.leaving.expanded : drawer.snap.active === 1,
  nested: dialog.nested,
  nestedDrawerOpen: drawer.nestedOpen > 0,
  nestedDrawerSwiping: drawer.nestedSwiping,
  swipeDirection: drawer.swipeDirection,
  swiping: drawer.swiping,
}));

// A text field can open the software keyboard. The drawer takes the focus by default.
usePopupElement(root, element, {
  get initialFocus() {
    return props.initialFocus ?? (() => element.value);
  },
  get finalFocus() {
    return props.finalFocus;
  },
});
watch(
  [element, () => root.open && shown.value],
  ([popup, visible], _, onCleanup) => {
    if (!popup || root.popup !== popup) return;
    onCleanup(() => {
      if (!root.popup || root.popup === popup) drawer.setPopupVisible(false);
    });
    // `v-show` removes `display: none` after this watcher.
    if (!visible) return;
    void nextTick(() => {
      if (root.popup === popup && root.open && shown.value) drawer.setPopupVisible(true);
    });
  },
  { flush: 'post' },
);
watch(
  element,
  (popup, _, onCleanup) => {
    if (!popup) return;
    const measure = () => drawer.setSizes({ popup: popup.offsetHeight });
    measure();
    onCleanup(observeResize([popup], measure));
  },
  { flush: 'post' },
);
// Direct writes keep a `ResizeObserver` update from a second slot render at an open and keep
// height updates from a reset of keyboard styles inside the popup. Vue keeps an unbound style
// property (`test/measurements/drawer.test.ts`).
watch(
  [element, () => drawer.nestedPresent, () => drawer.height, () => drawer.frontmostHeight] as const,
  ([popup, nestedPresent, height, frontmost]) => {
    if (!popup) return;
    if (nestedPresent && height > 0) popup.style.setProperty('--drawer-height', `${height}px`);
    else popup.style.removeProperty('--drawer-height');
    if (frontmost > 0) popup.style.setProperty('--drawer-frontmost-height', `${frontmost}px`);
    else popup.style.removeProperty('--drawer-frontmost-height');
  },
  { flush: 'sync', immediate: true },
);

const swipeStyle = useSwipeStyle(element, () => {
  const { x, y } = drawer.leaving ?? drawer.sample;
  return {
    '--drawer-swipe-movement-x': `${x}px`,
    '--drawer-swipe-movement-y': `${y}px`,
    '--drawer-swipe-progress': drawer.nestedProgress,
  };
});

function style() {
  const held = drawer.leaving;
  const offset = (held ? held.offset : drawer.snap.offset) ?? 0;
  return {
    // The popup follows the pointer with no delay of its own transition.
    transition: drawer.swiping ? 'none' : undefined,
    '--nested-drawers': drawer.nestedOpen,
    '--drawer-snap-point-offset': `${drawer.swipeDirection === 'up' ? -offset : offset}px`,
    '--drawer-swipe-strength': held ? held.strength : 1,
    ...swipeStyle(),
  };
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId(),
      role: dialog.role,
      tabindex: -1,
      'aria-labelledby': root.titleId,
      'aria-describedby': root.descriptionId,
      'aria-modal': dialog.modal === true ? 'true' : undefined,
      'data-expanded': state.value.expanded ? '' : undefined,
      'data-nested-drawer-open': state.value.nestedDrawerOpen ? '' : undefined,
      'data-nested-drawer-swiping': state.value.nestedDrawerSwiping ? '' : undefined,
      'data-swipe-direction': drawer.swipeDirection,
      'data-swiping': drawer.swiping ? '' : undefined,
      ...closedAttributes(root),
      style: style(),
    },
    withGivenLabels(attrs),
  );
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
  <div
    v-else
    v-show="shown"
    :id="elementId()"
    :role="dialog.role"
    tabindex="-1"
    :aria-labelledby="root.titleId"
    :aria-describedby="root.descriptionId"
    :aria-modal="dialog.modal === true ? 'true' : undefined"
    :data-expanded="state.expanded ? '' : undefined"
    :data-nested-drawer-open="state.nestedDrawerOpen ? '' : undefined"
    :data-nested-drawer-swiping="state.nestedDrawerSwiping ? '' : undefined"
    :data-swipe-direction="drawer.swipeDirection"
    :data-swiping="drawer.swiping ? '' : undefined"
    :hidden="closedHidden(root)"
    :inert="root.open ? undefined : true"
    :style="style()"
    v-bind="withGivenLabels(attrs)"
    :ref="setElement"
  >
    <slot v-if="entered" :state="state" />
  </div>
</template>
