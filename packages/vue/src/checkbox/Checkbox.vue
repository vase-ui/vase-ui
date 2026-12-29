<script setup lang="ts">
import { computed, inject, mergeProps, useAttrs, watch } from 'vue';
import { checkboxGroupKey } from '../checkbox-group/checkbox';
import { useChecked, type CheckedOwner } from '../common/checked';
import { useElement, type ElementSlotProps } from '../common/element';
import { fieldStateOf, useNativeControl } from '../field/control';
import type { CheckboxEmits, CheckboxProps, CheckboxState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxProps>(), {
  // An absent `modelValue` makes the checkbox uncontrolled.
  modelValue: undefined,
});
const emit = defineEmits<CheckboxEmits>();
defineSlots<{
  element?(scope: ElementSlotProps<CheckboxState>): unknown;
}>();

const attrs = useAttrs();
const group = inject(checkboxGroupKey, null);
const { element, setElement } = useElement<HTMLInputElement>();
const { field, elementId, shownId, isDisabled } = useNativeControl(element, {
  id: () => props.id,
  name: () => props.name,
  disabled: () => !!group?.disabled || props.disabled,
  readOnly: () => props.readonly,
});

// The group holds the state of its parent checkbox and of a checkbox with a `value`.
const isParent = computed(() => !!group?.hasAllValues && props.parent);
const inGroup = computed(() => !!group && (isParent.value || props.value !== undefined));
const owner = computed<CheckedOwner | undefined>(() => {
  if (!group || !inGroup.value) return undefined;
  const onEdit = () => group.onEdit();
  if (isParent.value) {
    return {
      onEdit,
      get checked() {
        return group.parent.checked;
      },
      press: () => group.pressParent(props.indeterminate),
    };
  }
  const value = props.value;
  if (value === undefined) return undefined;
  return {
    onEdit,
    get checked() {
      return group.value.includes(value);
    },
    press: (pressed) => group.pressChild(value, pressed),
  };
});

const isIndeterminate = computed(
  () => props.indeterminate || (isParent.value && !!group?.parent.indeterminate),
);
const {
  checked,
  required: isRequired,
  ariaReadonly,
  onClick,
  onChange,
  onBlur,
  fieldAndGiven,
} = useChecked({
  model: () => props.modelValue,
  defaultChecked: () => props.defaultChecked,
  readonly: () => props.readonly,
  required: () => props.required,
  // The group gives the form the values of its checked checkboxes.
  uncheckedValue: () => (inGroup.value ? undefined : props.uncheckedValue),
  element,
  field,
  owner: () => owner.value,
  emitChange: (next, details) => emit('checkedChange', next, details),
  emitModel: (next) => emit('update:modelValue', next),
  onAccepted() {
    if (props.indeterminate) emit('update:indeterminate', false);
  },
  // A click clears the `indeterminate` of the element.
  show: (el) => (el.indeterminate = isIndeterminate.value),
});
const state = computed<CheckboxState>(() => ({
  checked: checked.value,
  indeterminate: isIndeterminate.value,
  disabled: isDisabled.value,
  readonly: props.readonly,
  required: props.required,
  ...fieldStateOf(field),
}));

watch(
  [element, inGroup, () => (isParent.value ? undefined : props.value)],
  ([el, belongs, value], _, onCleanup) => {
    if (!el || !group || !belongs) return;
    onCleanup(
      group.addCheckbox({
        value,
        get id() {
          return shownId();
        },
        element: el,
        get disabled() {
          return state.value.disabled;
        },
      }),
    );
  },
  { flush: 'post' },
);

defineExpose({ element });

// A form gets no entry from the parent checkbox.
const nameInForm = () => (isParent.value ? undefined : (field?.name ?? props.name));
const controls = () => (isParent.value ? group?.parent.controls : undefined);
const dataIndeterminate = () => (isIndeterminate.value ? '' : undefined);

// After the attributes of the template. `indeterminate` is a DOM property with no attribute. A key
// with a dot writes no attribute on a server.
function lastProps() {
  return { '.indeterminate': isIndeterminate.value, ...fieldAndGiven(attrs) };
}

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps(
    {
      type: 'checkbox',
      id: elementId.value,
      name: nameInForm(),
      value: props.value,
      disabled: isDisabled.value,
      'aria-controls': controls(),
      'data-indeterminate': dataIndeterminate(),
      checked: checked.value,
      required: isRequired(),
      'aria-readonly': ariaReadonly(),
      onClick,
      onChange,
      onBlur,
    },
    lastProps(),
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
    :id="elementId"
    :name="nameInForm()"
    :value="props.value"
    :disabled="isDisabled"
    :aria-controls="controls()"
    :data-indeterminate="dataIndeterminate()"
    :checked="checked"
    :required="isRequired()"
    :aria-readonly="ariaReadonly()"
    :onClick="onClick"
    :onChange="onChange"
    :onBlur="onBlur"
    v-bind="lastProps()"
    :ref="setElement"
  />
</template>
