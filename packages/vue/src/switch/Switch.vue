<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { useChecked } from '../common/checked';
import { useElement, type ElementSlotProps } from '../common/element';
import { fieldStateOf, useNativeControl } from '../field/control';
import type { SwitchEmits, SwitchProps, SwitchState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SwitchProps>(), {
  // An absent `modelValue` makes the switch uncontrolled.
  modelValue: undefined,
  focusableWhenDisabled: false,
});
const emit = defineEmits<SwitchEmits>();
defineSlots<{
  element?(scope: ElementSlotProps<SwitchState>): unknown;
}>();

const attrs = useAttrs();
const { element, setElement } = useElement<HTMLInputElement>();
const { field, elementId, inDisabledFieldset, isDisabled } = useNativeControl(element, {
  id: () => props.id,
  name: () => props.name,
  disabled: () => props.disabled,
  readOnly: () => props.readonly,
});
// A disabled `<fieldset>` takes each input in it out of the tab order. A `Fieldset.Root` with
// another element does the same.
const keepsFocus = computed(
  () => isDisabled.value && props.focusableWhenDisabled && !inDisabledFieldset.value,
);

const {
  checked,
  required: isRequired,
  ariaReadonly,
  onClick: keepClick,
  onChange,
  onBlur,
  fieldAndGiven,
} = useChecked({
  model: () => props.modelValue,
  defaultChecked: () => props.defaultChecked,
  readonly: () => props.readonly,
  required: () => props.required && !keepsFocus.value,
  uncheckedValue: () => props.uncheckedValue,
  element,
  field,
  emitChange: (next, details) => emit('checkedChange', next, details),
  emitModel: (next) => emit('update:modelValue', next),
});
const state = computed<SwitchState>(() => ({
  checked: checked.value,
  disabled: isDisabled.value,
  readonly: props.readonly,
  required: props.required,
  ...fieldStateOf(field),
}));

defineExpose({ element });

// A native disabled switch gets no `mousedown`, `mouseup` or `click`, and no ancestor gets them
// in the bubble phase (test/measurements/switch.test.ts).
function stopWhileDisabled(event: Event) {
  if (!keepsFocus.value) return false;
  if (event.type === 'click') event.preventDefault();
  event.stopImmediatePropagation();
  return true;
}

function onClick(event: MouseEvent) {
  if (!stopWhileDisabled(event)) keepClick(event);
}

// Enter on a native checkbox submits its form (test/measurements/switch.test.ts).
function onKeydown(event: KeyboardEvent) {
  if (keepsFocus.value && event.key === 'Enter') event.preventDefault();
}

// An input with no `name` puts no entry in `FormData` (test/measurements/switch.test.ts).
const nameInForm = () => (keepsFocus.value ? undefined : (field?.name ?? props.name));
const ariaDisabled = () => (keepsFocus.value ? 'true' : undefined);

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps(
    {
      type: 'checkbox',
      role: 'switch',
      id: elementId.value,
      name: nameInForm(),
      disabled: isDisabled.value && !keepsFocus.value,
      'aria-disabled': ariaDisabled(),
      checked: checked.value,
      required: isRequired(),
      'aria-readonly': ariaReadonly(),
      onClick,
      onMousedown: stopWhileDisabled,
      onMouseup: stopWhileDisabled,
      onChange,
      onBlur,
    },
    fieldAndGiven(attrs),
    // Runs after the key listeners of the developer, so they see `defaultPrevented` as false.
    { onKeydown },
  );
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
    type="checkbox"
    role="switch"
    :id="elementId"
    :name="nameInForm()"
    :disabled="isDisabled && !keepsFocus"
    :aria-disabled="ariaDisabled()"
    :checked="checked"
    :required="isRequired()"
    :aria-readonly="ariaReadonly()"
    :onClick="onClick"
    :onMousedown="stopWhileDisabled"
    :onMouseup="stopWhileDisabled"
    :onChange="onChange"
    :onBlur="onBlur"
    v-bind="fieldAndGiven(attrs)"
    :onKeydown="onKeydown"
    :ref="setElement"
  />
</template>
