<script setup lang="ts" generic="Payload = unknown">
import { computed, useId } from 'vue';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { usePopupHover } from '../popup/hover';
import { usePopupTrigger } from '../popup/trigger';
import { useTriggerRoot, type PopoverHandle } from './root';
import type { PopoverTriggerProps, PopoverTriggerState } from './types';

const props = withDefaults(defineProps<PopoverTriggerProps<Payload>>(), {
  disabled: false,
  openOnHover: false,
  delay: 300,
  closeDelay: 0,
});
defineSlots<{
  default?(scope: { state: PopoverTriggerState }): unknown;
  element?(scope: ElementSlotProps<PopoverTriggerState>): unknown;
}>();

const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const context = useTriggerRoot(() => props.handle as PopoverHandle | undefined);
const root = () => context.value?.root ?? null;
const elementId = computed(() => givenId(props.id) ?? generatedId);

// A tap leaves the pointer where it was. A hover then moves nothing until another input opens the
// popover.
const tapOpen = () => {
  const current = root();
  return current?.reason === 'trigger-press' && current.interaction === 'touch';
};
const hover = usePopupHover(root, {
  trigger: element,
  enabled: () => props.openOnHover && !tapOpen(),
  delay: () => props.delay,
  closeDelay: () => props.closeDelay,
});
const trigger = usePopupTrigger(root, {
  element,
  id: () => elementId.value,
  payload: () => props.payload,
  disabled: () => props.disabled,
  tag: useAsTag(() => props.as, 'button'),
  closesAtPress: (event) => !props.openOnHover || hover.closesAtPress(event),
});

const state = computed<PopoverTriggerState>(() => ({
  open: trigger.open.value,
  disabled: trigger.button.disabled.value,
}));

const hoverListeners = () => (props.openOnHover ? hover.listeners : undefined);
const pressed = () => (trigger.open.value && root()?.reason === 'trigger-press' ? '' : undefined);
function onKeydown(event: KeyboardEvent) {
  if (trigger.open.value) context.value?.focus.onTriggerKeydown(event);
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return trigger.button.mergeAttributes({
    ...hoverListeners(),
    id: elementId.value,
    'aria-haspopup': 'dialog',
    'aria-expanded': trigger.open.value ? 'true' : 'false',
    'aria-controls': trigger.popupId(),
    'data-pressed': pressed(),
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
    :id="elementId"
    :type="trigger.type"
    :disabled="state.disabled"
    :aria-haspopup="own('dialog')"
    :aria-expanded="state.open ? 'true' : 'false'"
    :aria-controls="trigger.popupId()"
    :data-pressed="pressed()"
    :onPointerenter="hoverListeners()?.onPointerenter"
    :onPointermove="hoverListeners()?.onPointermove"
    :onPointerleave="hoverListeners()?.onPointerleave"
    :onPointerover="hoverListeners()?.onPointerover"
    :onClick="trigger.onClick"
    :onMousedown="trigger.button.stopWhileDisabled"
    :onMouseup="trigger.button.stopWhileDisabled"
    :onKeydown="onKeydown"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
