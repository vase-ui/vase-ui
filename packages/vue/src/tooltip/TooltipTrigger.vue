<script setup lang="ts" generic="Payload = unknown">
import { computed, useId, watch } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { useOpenOnFocus, usePopupHover } from '../popup/hover';
import { useTriggerEntry } from '../popup/trigger';
import { injectGroup, isActive, setTriggerGroup } from './group';
import { innerTriggerEvents, useTriggerRoot, type TooltipHandle } from './root';
import type { TooltipTriggerProps, TooltipTriggerState } from './types';

const props = withDefaults(defineProps<TooltipTriggerProps<Payload>>(), {
  disabled: false,
  delay: undefined,
  closeDelay: undefined,
  closeOnClick: true,
});
defineSlots<{
  default?(scope: { state: TooltipTriggerState }): unknown;
  element?(scope: ElementSlotProps<TooltipTriggerState>): unknown;
}>();

// The open delay of Base UI for a trigger with no `delay` and no provider.
const OPEN_DELAY = 600;

const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const context = useTriggerRoot(() => props.handle as TooltipHandle | undefined);
const root = () => context.value?.root ?? null;
const group = injectGroup();
const asTag = useAsTag(() => props.as, 'button');
const elementId = computed(() => givenId(props.id) ?? generatedId);
const triggerDisabled = computed(() => props.disabled || !!context.value?.disabled);
// A press, a close by Escape or by a press on a trigger, and a window that gets the focus again:
// the focus of the trigger opens nothing until the focus or the mouse pointer leaves the trigger.
const blocked = { value: false };

watch(element, (trigger) => trigger && setTriggerGroup(trigger, group), { flush: 'sync' });
useTriggerEntry(root, {
  get id() {
    return elementId.value;
  },
  get element() {
    return element.value;
  },
  get payload() {
    return props.payload;
  },
  get disabled() {
    return triggerDisabled.value;
  },
});

const open = computed(() => {
  const current = root();
  return !!current?.open && current.activeTriggerId === elementId.value;
});
watch(
  open,
  (isOpen) => {
    const reason = root()?.reason;
    if (!isOpen && (reason === 'escape-key' || reason === 'trigger-press')) blocked.value = true;
  },
  { flush: 'sync' },
);

const hover = usePopupHover(root, {
  trigger: element,
  enabled: () => !triggerDisabled.value,
  delay: () =>
    group.provider && isActive(group) ? 0 : (props.delay ?? group.delay() ?? OPEN_DELAY),
  closeDelay: () => props.closeDelay ?? group.closeDelay() ?? 0,
  hoverablePopup: () => !!context.value?.hoverable,
  openOnDisabled: true,
  inner: (event) => innerTriggerEvents.has(event),
});
const focus = useOpenOnFocus(root, {
  element,
  disabled: () => triggerDisabled.value,
  inner: (event) => innerTriggerEvents.has(event),
  blocked,
});

function onPointerenter(event: PointerEvent) {
  hover.listeners.onPointerenter(event);
  context.value?.cursor.onTriggerPointer(event);
}
function onPointermove(event: PointerEvent) {
  hover.listeners.onPointermove(event);
  context.value?.cursor.onTriggerPointer(event);
}
function onPointerleave(event: PointerEvent) {
  hover.listeners.onPointerleave();
  if (event.pointerType === 'mouse') blocked.value = false;
}
function onPointerover(event: PointerEvent) {
  hover.listeners.onPointerover(event);
  if (!triggerDisabled.value) innerTriggerEvents.add(event);
}
function onFocusin(event: FocusEvent) {
  focus.listeners.onFocusin(event);
  if (!triggerDisabled.value) innerTriggerEvents.add(event);
}
// A key press on a button gives only `click` (test/measurements/tooltip.test.ts).
function onPress(event: MouseEvent) {
  if (!props.closeOnClick) return;
  blocked.value = true;
  root()?.request(false, 'trigger-press', event, element.value);
}

const state = computed<TooltipTriggerState>(() => ({
  open: open.value,
  disabled: triggerDisabled.value,
}));

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    id: elementId.value,
    // The `element` slot and a component in `as` render an element that gives its own `type`. An
    // attribute that is `undefined` would remove it.
    ...(asTag() === 'button' && { type: 'button' }),
    'data-popup-open': open.value ? '' : undefined,
    'data-trigger-disabled': triggerDisabled.value ? '' : undefined,
    onPointerenter,
    onPointermove,
    onPointerleave,
    onPointerover,
    onPointerdown: onPress,
    onClick: onPress,
    onFocusin,
    onFocusout: focus.listeners.onFocusout,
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
  <button
    v-else
    :id="elementId"
    :type="own('button')"
    :data-popup-open="open ? '' : undefined"
    :data-trigger-disabled="triggerDisabled ? '' : undefined"
    :onPointerenter="onPointerenter"
    :onPointermove="onPointermove"
    :onPointerleave="onPointerleave"
    :onPointerover="onPointerover"
    :onPointerdown="onPress"
    :onClick="onPress"
    :onFocusin="onFocusin"
    :onFocusout="focus.listeners.onFocusout"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
