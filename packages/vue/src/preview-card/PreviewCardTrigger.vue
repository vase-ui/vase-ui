<script setup lang="ts" generic="Payload = unknown">
import { computed, useId } from 'vue';
import { runLast } from '../common/button';
import MergedProps from '../common/MergedProps.vue';
import { useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { useOpenOnFocus, usePopupHover } from '../popup/hover';
import { onKeydown as onLayerKeydown } from '../popup/layer';
import { useTriggerEntry } from '../popup/trigger';
import { recordHoveredLine } from './line';
import { useTriggerRoot, type PreviewCardHandle } from './root';
import type { PreviewCardTriggerProps, PreviewCardTriggerState } from './types';

const props = withDefaults(defineProps<PreviewCardTriggerProps<Payload>>(), {
  delay: 600,
  closeDelay: 300,
});
defineSlots<{
  default?(scope: { state: PreviewCardTriggerState }): unknown;
  element?(scope: ElementSlotProps<PreviewCardTriggerState>): unknown;
}>();

const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const context = useTriggerRoot(() => props.handle as PreviewCardHandle | undefined);
const root = () => context.value?.root ?? null;
const elementId = computed(() => givenId(props.id) ?? generatedId);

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
  disabled: false,
});
const open = computed(() => {
  const current = root();
  return !!current?.open && current.activeTriggerId === elementId.value;
});

const hover = usePopupHover(root, {
  trigger: element,
  enabled: () => true,
  delay: () => props.delay,
  closeDelay: () => props.closeDelay,
});
const focus = useOpenOnFocus(root, { element, delay: () => props.delay });

const state = computed<PreviewCardTriggerState>(() => ({ open: open.value }));

// An open by hover in the same event reads the line, so the trigger records it first.
function onPointerenter(event: PointerEvent) {
  recordHoveredLine(event);
  hover.listeners.onPointerenter(event);
}
function onPointermove(event: PointerEvent) {
  recordHoveredLine(event);
  hover.listeners.onPointermove(event);
}
// The link has the focus, so its ancestors get no Escape that closes the card. A listener of the
// developer on the link runs first and can call `preventDefault()`.
function onKeydownCapture(event: KeyboardEvent) {
  runLast(event, onLayerKeydown);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return {
    id: elementId.value,
    'data-popup-open': open.value ? '' : undefined,
    ...hover.listeners,
    onPointerenter,
    onPointermove,
    ...focus.listeners,
    onKeydownCapture,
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
  <a
    v-else
    :id="elementId"
    :data-popup-open="own(open ? '' : undefined)"
    :onPointerenter="onPointerenter"
    :onPointermove="onPointermove"
    :onPointerleave="hover.listeners.onPointerleave"
    :onPointerover="hover.listeners.onPointerover"
    :onFocusin="focus.listeners.onFocusin"
    :onFocusout="focus.listeners.onFocusout"
    :onKeydownCapture="onKeydownCapture"
    :ref="setElement"
  >
    <slot :state="state" />
  </a>
</template>
