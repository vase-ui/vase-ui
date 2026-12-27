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
  joinDescribedBy,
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

const ownProps = computed(() => ({
  id: elementId.value,
  name: field?.name ?? props.name,
  disabled: isDisabled.value,
  readonly: props.readonly,
  value: value.value,
  ...(field && controlAttributes(field)),
  onInput,
  onBlur,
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

function elementProps() {
  return mergeProps(ownProps.value, joinDescribedBy(attrs, field));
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
  <input v-else v-bind="elementProps()" :ref="setElement" />
</template>
