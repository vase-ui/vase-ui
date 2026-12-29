<script setup lang="ts">
import { computed, inject } from 'vue';
import { useButton } from '../common/button';
import { createError } from '../common/createError';
import MergedProps from '../common/MergedProps.vue';
import { useAsTag, useElement, useOwnBinding, type ElementSlotProps } from '../common/element';
import { chipKey, createComboboxDetails, injectChipsOf, injectComboboxRoot } from './root';
import type { ComboboxChipRemoveProps, ComboboxChipRemoveState } from './types';

const props = withDefaults(defineProps<ComboboxChipRemoveProps>(), { disabled: false });
defineSlots<{
  default?(scope: { state: ComboboxChipRemoveState }): unknown;
  element?(scope: ElementSlotProps<ComboboxChipRemoveState>): unknown;
}>();

const context = injectComboboxRoot('ChipRemove');
injectChipsOf('ChipRemove');
const chip = inject(chipKey, null) ?? missingChip();

function missingChip(): never {
  throw createError(11);
}
const { element, setElement } = useElement<HTMLElement>();
const own = useOwnBinding();
const button = useButton({
  element,
  disabled: () => chip.disabled || props.disabled,
  type: 'button',
  tag: useAsTag(() => props.as, 'button'),
});
const state = computed<ComboboxChipRemoveState>(() => ({ disabled: button.disabled.value }));

// The input keeps the focus (test/measurements/combobox.test.ts, "a press in a popup while a text
// input has the focus").
function onMousedown(event: MouseEvent) {
  if (!button.stopWhileDisabled(event)) event.preventDefault();
}

// Removes the value of the chip, and gives the focus to the input.
function onClick(event: MouseEvent) {
  if (button.stopWhileDisabled(event) || context.readonly) return;
  const details = createComboboxDetails('chip-remove-press', event);
  chip.remove(event, details);
  context.input?.focus();
  if (!details.isPropagationAllowed) event.stopPropagation();
}

// The attributes of the template, for `as` and the `element` slot.
function ownProps() {
  return button.mergeAttributes({ tabindex: -1, onMousedown, onClick });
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
    :disabled="state.disabled"
    :type="own('button')"
    :tabindex="own(-1)"
    :onClick="onClick"
    :onMousedown="onMousedown"
    :onMouseup="button.stopWhileDisabled"
    :ref="setElement"
  >
    <slot :state="state" />
  </button>
</template>
