<script setup lang="ts">
import { computed, onScopeDispose, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { createError } from '../common/createError';
import {
  dynamic,
  useAsTag,
  useElement,
  useOwnBinding,
  type ElementSlotProps,
} from '../common/element';
import { platform } from '../common/platform';
import { usePopupHover } from '../popup/hover';
import { interactionOf } from '../popup/root';
import { isVirtualPress } from '../popup/trigger';
import { ariaSelected, menuItemAttributes, useMenuItem } from './item';
import { injectMenu, registerSubmenuTrigger } from './root';
import type { MenuSubmenuTriggerProps, MenuSubmenuTriggerState } from './types';

const props = withDefaults(defineProps<MenuSubmenuTriggerProps>(), {
  disabled: false,
  openOnHover: true,
  delay: 100,
  closeDelay: 0,
});
defineSlots<{
  default?(scope: { state: MenuSubmenuTriggerState }): unknown;
  element?(scope: ElementSlotProps<MenuSubmenuTriggerState>): unknown;
}>();

const submenu = injectMenu('SubmenuTrigger');
const parent = submenu.parent;
if (!parent) {
  throw createError(30);
}
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const item = useMenuItem({
  part: 'SubmenuTrigger',
  element,
  id: () => props.id,
  label: () => props.label,
  disabled: () => props.disabled || submenu.disabled,
  tag: useAsTag(() => props.as, 'div'),
  role: 'menuitem',
  menu: parent,
  keep: () => submenu.root.open,
});
const { root } = submenu;
const removeTrigger = root.addTrigger({
  get id() {
    return item.id.value;
  },
  get element() {
    return element.value;
  },
  payload: undefined,
  get disabled() {
    return item.disabled.value;
  },
});
onScopeDispose(removeTrigger);
watch(
  element,
  (el, _, onCleanup) => {
    if (el) onCleanup(registerSubmenuTrigger(el, submenu));
  },
  { immediate: true },
);

const hover = usePopupHover(() => root, {
  trigger: element,
  enabled: () => props.openOnHover && !item.disabled.value,
  delay: () => props.delay,
  closeDelay: () => props.closeDelay,
  // A menu that opens under a pointer that rests opens no submenu.
  // A pointer that moves in the triangle to the open submenu of a sibling opens nothing.
  startOnMove: (event) =>
    parent.list.moved(event) &&
    (parent.openChild === submenu ||
      !parent.openChild?.hover.value?.approaches({ x: event.clientX, y: event.clientY })),
  passOn(target) {
    if (!parent.root.popup?.contains(target)) return false;
    // A move out of the triangle highlights its item with its own event. A pointer that rests in
    // the triangle makes no such move.
    if (hover.inTriangle) parent.highlightUnder(target);
    return true;
  },
  stayAfterEnter: true,
});
submenu.hover.value = {
  get inTriangle() {
    return hover.inTriangle;
  },
  approaches: (point) => hover.approaches(point),
  get closeDelay() {
    return props.closeDelay;
  },
};

// A query that the trigger does not match closes its submenu. A listener that cancels the close
// keeps the submenu, and its trigger shows while it is open.
watch(item.matches, (matches) => {
  if (!matches && root.open) root.request(false, 'none', new Event('vase-ui'));
});

const { menu, listItem, id: itemId, highlighted, shown, disabled: isDisabled } = item;
const open = computed(() => root.open);
const state = computed<MenuSubmenuTriggerState>(() => ({
  open: open.value,
  disabled: isDisabled.value,
  highlighted: highlighted.value,
}));

// A key click knows itself by the key before it.
let keyClick = false;
function onKeydown(event: KeyboardEvent) {
  // The typeahead takes a Space while the user types.
  keyClick = !event.defaultPrevented && (event.key === 'Enter' || event.key === ' ');
}

// A key that a listener prevented gave no click, and the click of this press is no key click.
// A press of a screen reader acts as a key click.
let virtualPress = false;
function onPointerdown(event: PointerEvent) {
  keyClick = false;
  virtualPress = isVirtualPress(event);
}

function onClick(event: MouseEvent) {
  if (item.button?.stopWhileDisabled(event)) return;
  const fromKey = keyClick;
  const virtual = virtualPress || event.detail === 0;
  keyClick = false;
  virtualPress = false;
  // A click with no press enters a submenu that a hover opened.
  if ((fromKey || virtual) && (!root.open || submenu.hoverOpen)) {
    submenu.openWithKey('first', 'trigger-press', event, element.value);
    return;
  }
  // A mouse that moves on the trigger opens the submenu.
  if (props.openOnHover && event.detail !== 0 && interactionOf(event) === 'mouse') return;
  root.request(!root.open, 'trigger-press', event, element.value);
}

function onPointermove(event: PointerEvent) {
  listItem.onPointermove(event);
  hover.listeners.onPointermove(event);
}
function onPointerleave(event: PointerEvent) {
  listItem.onPointerleave(event);
  hover.listeners.onPointerleave();
}
function onItemKeydown(event: KeyboardEvent) {
  item.onKeydown(event);
  onKeydown(event);
}

const popupRole = () => (submenu.filter ? 'dialog' : 'menu');
// A change of `aria-expanded` on the focused trigger makes VoiceOver read that change in place of
// the first item of the submenu. `aria-haspopup` still says that the item opens a submenu.
function expanded() {
  if (open.value && platform.os.apple && root.interaction === 'keyboard') return undefined;
  return open.value ? 'true' : 'false';
}
// A filterable submenu opens a dialog, so its trigger controls the popup.
function controlled() {
  if (!open.value) return undefined;
  return (!submenu.filter && submenu.ids.list) || submenu.ids.popup || undefined;
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return menuItemAttributes(item, {
    'aria-haspopup': popupRole(),
    'aria-expanded': expanded(),
    'aria-controls': controlled(),
    'data-popup-open': open.value ? '' : undefined,
    onKeydown,
    onPointerdown,
    onClick,
    ...hover.listeners,
  });
}

defineExpose({ element });
</script>

<template>
  <MergedProps v-if="$slots.element" v-slot="{ props: merged }" v-bind="ownProps()">
    <slot name="element" :props="merged" :elementRef="setElement" :state="state" />
  </MergedProps>
  <component :is="as" v-else-if="as" v-bind="own(ownProps())" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    :id="itemId"
    :role="own(item.role)"
    :aria-selected="ariaSelected(menu, highlighted)"
    :aria-haspopup="popupRole()"
    :aria-expanded="expanded()"
    :aria-controls="controlled()"
    :data-popup-open="open ? '' : undefined"
    :aria-disabled="isDisabled ? 'true' : undefined"
    :hidden="shown ? undefined : true"
    :tabindex="menu.list.tabindex(highlighted)"
    :data-highlighted="highlighted ? '' : undefined"
    :onClick="dynamic(onClick)"
    :onMousedown="dynamic(item.onMousedown)"
    :onMouseup="dynamic(item.button?.stopWhileDisabled)"
    :onPointerdown="dynamic(onPointerdown)"
    :onPointerenter="dynamic(hover.listeners.onPointerenter)"
    :onPointerover="dynamic(hover.listeners.onPointerover)"
    :onPointermove="dynamic(onPointermove)"
    :onPointerleave="dynamic(onPointerleave)"
    :onFocus="dynamic(listItem.onFocus)"
    :onKeydown="dynamic(onItemKeydown)"
    :onKeydownCapture="item.button?.onKeyCapture"
    :onKeyupCapture="item.button?.onKeyCapture"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
