<script setup lang="ts">
import { computed, mergeProps, toRaw, useAttrs } from 'vue';
import { useButton } from '../common/button';
import { useAsTag, useElement, type ElementSlotProps } from '../common/element';
import { isRichLabel } from '../common/label';
import { hasContent, useGivenSlot, useToastControl } from './label';
import { injectToastRoot } from './root';
import type { ToastActionProps, ToastActionState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ToastActionProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: ToastActionState }): unknown;
  element?(scope: ElementSlotProps<ToastActionState>): unknown;
}>();

const root = injectToastRoot('Action');
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
useToastControl(element);
const {
  disabled: isDisabled,
  stopWhileDisabled,
  mergeAttributes,
} = useButton({
  element,
  disabled: () => props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const givenSlot = useGivenSlot();
// The content of the toast wins over the slot.
const content = computed(() => root.toast.actionProps?.children);
const shown = computed(() =>
  content.value === undefined ? !!givenSlot.value : hasContent(content.value),
);

const state = computed<ToastActionState>(() => ({ type: root.toast.type }));

/** The attributes of the toast win over those of the developer, because they are of one toast. */
function givenProps() {
  const { children: _children, ...actionAttrs } = root.toast.actionProps ?? {};
  return mergeProps(attrs, actionAttrs as Record<string, unknown>);
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(mergeAttributes({ 'data-type': state.value.type }), givenProps());
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="shown && $slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="shown && as" v-bind="elementProps()" :ref="setElement">
    <component :is="toRaw(content)" v-if="isRichLabel(content)" />
    <template v-else-if="content !== undefined">{{ content }}</template>
    <slot v-else :state="state" />
  </component>
  <button
    v-else-if="shown"
    :disabled="isDisabled"
    type="button"
    :data-type="state.type"
    :onClick="stopWhileDisabled"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    v-bind="givenProps()"
    :ref="setElement"
  >
    <component :is="toRaw(content)" v-if="isRichLabel(content)" />
    <template v-else-if="content !== undefined">{{ content }}</template>
    <slot v-else :state="state" />
  </button>
</template>
