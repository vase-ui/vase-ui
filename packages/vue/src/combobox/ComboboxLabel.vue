<script setup lang="ts">
import { computed, inject, mergeProps, onScopeDispose, useAttrs } from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { useElementId } from '../common/id';
import { fieldKey, fieldStateAttributes } from '../field/control';
import { injectComboboxRoot } from './root';
import type { ComboboxLabelProps, ComboboxLabelState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<ComboboxLabelProps>();
defineSlots<{
  default?(scope: { state: ComboboxLabelState }): unknown;
  element?(scope: ElementSlotProps<ComboboxLabelState>): unknown;
}>();

const context = injectComboboxRoot('Label');
const field = inject(fieldKey, null);
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLElement>();
const label = useElementId(element, () => props.id);
onScopeDispose(context.setLabel(label));

const state = computed<ComboboxLabelState>(() => ({
  disabled: context.disabled,
  touched: field?.state.touched ?? false,
  dirty: field?.state.dirty ?? false,
  valid: field?.state.valid ?? null,
  filled: field?.state.filled ?? false,
}));

// A press on the label moves the focus to the control. A `<label>` would open a popup at a press
// on its button (test/measurements/combobox.test.ts, "a press on a `<label for>` of a button").
function onClick() {
  if (!context.disabled) context.control?.focus();
}

function elementProps() {
  return mergeProps(
    { id: label.ownId, ...fieldStateAttributes(state.value, context.disabled), onClick },
    attrs,
  );
}

defineExpose({ element });
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
