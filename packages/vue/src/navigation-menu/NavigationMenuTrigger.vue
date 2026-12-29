<script setup lang="ts">
import { computed, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { ownerWindow } from '../common/owner';
import { usePopupHover } from '../popup/hover';
import { usePopupTrigger } from '../popup/trigger';
import { useKeyGroupItem } from './keys';
import { injectItem, injectNavigationMenuRoot } from './root';
import type { NavigationMenuTriggerProps, NavigationMenuTriggerState } from './types';

const props = withDefaults(defineProps<NavigationMenuTriggerProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: NavigationMenuTriggerState }): unknown;
  element?(scope: ElementSlotProps<NavigationMenuTriggerState>): unknown;
}>();

const root = injectNavigationMenuRoot('Trigger');
const item = injectItem('Trigger');
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const elementId = computed(() => givenId(props.id) ?? generatedId);
const popup = () => root.popup;
useKeyGroupItem(element);

const hover = usePopupHover(popup, {
  trigger: element,
  enabled: () => true,
  // An open menu, or a menu that leaves, goes to another trigger at once.
  delay: () => (root.popup.open || root.popup.leaving ? 0 : root.delay),
  closeDelay: () => root.closeDelay,
  closes: () => !root.inline,
});
const trigger = usePopupTrigger(popup, {
  element,
  id: () => elementId.value,
  payload: () => item.value,
  disabled: () => props.disabled,
  tag: useAsTag(() => props.as, 'button'),
  // An inline root closes only by a link, by code or by its model.
  closesAtPress: (event) => !root.inline && hover.closesAtPress(event),
  focusableWhenDisabled: () => true,
});
const { button } = trigger;

const state = computed<NavigationMenuTriggerState>(() => ({
  open: trigger.open.value,
  disabled: button.disabled.value,
}));

// The key that opens the item: down in a horizontal root, and the side of the text end in a
// vertical one. The focus stays on the trigger.
function onKeydown(event: KeyboardEvent) {
  const target = event.currentTarget as HTMLElement;
  if (root.nested || button.disabled.value || event.target !== target) return;
  const rtl = ownerWindow(target).getComputedStyle(target).direction === 'rtl';
  const key = root.orientation === 'vertical' ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
  if (event.key !== key) return;
  event.preventDefault();
  event.stopPropagation();
  root.popup.request(true, 'list-navigation', event, target);
}

const controls = () => (trigger.open.value && item.contentId ? item.contentId : undefined);

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({
    ...hover.listeners,
    id: elementId.value,
    'aria-expanded': trigger.open.value ? 'true' : 'false',
    'aria-controls': controls(),
    onClick: trigger.onClick,
    onKeydown,
  });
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
  <button
    v-else
    :aria-disabled="state.disabled && button.focusable() ? 'true' : undefined"
    :disabled="state.disabled && !button.focusable()"
    :type="trigger.type"
    :id="elementId"
    :aria-expanded="own(state.open ? 'true' : 'false')"
    :aria-controls="controls()"
    :onPointerenter="hover.listeners.onPointerenter"
    :onPointermove="hover.listeners.onPointermove"
    :onPointerleave="hover.listeners.onPointerleave"
    :onPointerover="hover.listeners.onPointerover"
    :onClick="trigger.onClick"
    :onMousedown="button.stopWhileDisabled"
    :onMouseup="button.stopWhileDisabled"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
