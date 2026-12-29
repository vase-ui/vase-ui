<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { afterRender } from '../common/afterRender';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { useElement, type ElementSlotProps } from '../common/element';
import { useFormReset } from '../common/formEvents';
import { useModel } from '../common/model';
import {
  controlAttributes,
  fieldStateOf,
  givenAttributes,
  useNativeControl,
} from '../field/control';
import type { InputEmits, InputProps, InputState } from './types';

type TextElement = HTMLInputElement | HTMLTextAreaElement;

defineOptions({ inheritAttrs: false });

const props = defineProps<InputProps>();
const emit = defineEmits<InputEmits>();
defineSlots<{
  element?(scope: ElementSlotProps<InputState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<TextElement>();
const { field, elementId, isDisabled } = useNativeControl(element, {
  id: () => props.id,
  name: () => props.name,
  disabled: () => props.disabled,
  readOnly: () => props.readonly,
});

const { value, setOwn, resetValue } = useModel(
  () => (props.modelValue === undefined ? undefined : String(props.modelValue)),
  String(props.modelValue ?? props.defaultValue ?? ''),
);

const state = computed<InputState>(() => ({
  disabled: isDisabled.value,
  ...fieldStateOf(field),
}));

field?.watchValue(() => [value.value, value.value !== '']);

useFormReset(element, () => {
  const reset = resetValue(String(props.defaultValue ?? ''));
  if (value.value !== reset) changeValue(reset);
  // The reset empties a `<textarea>` (test/measurements/input.test.ts).
  showValue();
  field?.onReset();
});

defineExpose({ element });

const nameInForm = () => field?.name ?? props.name;

// The attributes of the field and then those of the developer, after those of the template.
function fieldAndGiven() {
  return { ...(field && controlAttributes(field)), ...givenAttributes(attrs, field) };
}

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps(
    {
      id: elementId.value,
      name: nameInForm(),
      disabled: isDisabled.value,
      readonly: props.readonly,
      value: value.value,
      onInput,
      onBlur,
    },
    fieldAndGiven(),
  );
}

// The binding of `value` writes only a value that changed. When the parent refuses a value, or a
// listener cancels an edit, the element must show the value again. A write of the same value
// removes text that the value does not hold, such as the bad input of a number input
// (test/measurements/input.test.ts).
function showValue() {
  const el = element.value;
  if (el && el.value !== value.value) el.value = value.value;
}

function changeValue(next: string) {
  setOwn(next);
  emit('update:modelValue', next);
}

function onInput(event: Event) {
  const next = (event.currentTarget as TextElement).value;
  const details = createChangeEventDetails('none', event);
  emit('valueChange', next, details);
  if (!details.isCanceled) changeValue(next);
  // The parent can refuse or change a controlled value, also in its own `input` listener.
  void afterRender(() => {
    // An input that this render unmounted is no control of the field.
    if (!element.value) return;
    showValue();
    if (!details.isCanceled) field?.onEdit();
  });
}

function onBlur(event: FocusEvent) {
  field?.onLeave(event.currentTarget as Element);
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
  />
  <input
    v-else
    :id="elementId"
    :name="nameInForm()"
    :disabled="isDisabled"
    :readonly="readonly"
    :value="value"
    :onInput="onInput"
    :onBlur="onBlur"
    v-bind="fieldAndGiven()"
    :ref="setElement"
  />
</template>
