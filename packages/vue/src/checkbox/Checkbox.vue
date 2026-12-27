<script setup lang="ts">
import { computed, inject, mergeProps, useAttrs, watch } from 'vue';
import { checkboxGroupKey } from '../checkbox-group/checkbox';
import { useChecked, type CheckedOwner } from '../common/checked';
import { useElement, type ElementSlotProps } from '../common/element';
import { fieldStateOf, joinDescribedBy, useNativeControl } from '../field/control';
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
const native = useNativeControl(element, {
  id: () => props.id,
  name: () => props.name,
  disabled: () => props.disabled,
  readOnly: () => props.readonly,
});
const { field, elementId, shownId } = native;

// The group holds the state of its parent checkbox and of a checkbox with a `value`.
const isParent = computed(() => !!group?.hasAllValues && props.parent);
const inGroup = computed(() => !!group && (isParent.value || props.value !== undefined));
const owner = computed<CheckedOwner | undefined>(() => {
  if (!group || !inGroup.value) return undefined;
  const common = { onEdit: () => group.onEdit(), onReset: group.onReset };
  if (isParent.value) {
    return {
      ...common,
      get checked() {
        return group.parent.checked;
      },
      press: () => group.pressParent(props.indeterminate),
    };
  }
  const value = props.value;
  if (value === undefined) return undefined;
  return {
    ...common,
    get checked() {
      return group.value.includes(value);
    },
    press: (pressed) => group.pressChild(value, pressed),
  };
});

const isIndeterminate = computed(
  () => props.indeterminate || (isParent.value && !!group?.parent.indeterminate),
);
const { checked, attributes } = useChecked({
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
// A field between the group and the checkbox does not count the disabled state of the group.
const isDisabled = computed(() => native.isDisabled.value || !!group?.disabled);
const state = computed<CheckboxState>(() => ({
  checked: checked.value,
  indeterminate: isIndeterminate.value,
  disabled: isDisabled.value,
  readonly: props.readonly,
  required: props.required,
  ...fieldStateOf(field),
}));

const ownProps = computed(() => ({
  type: 'checkbox',
  id: elementId.value,
  // A form gets no entry from the parent checkbox.
  name: isParent.value ? undefined : (field?.name ?? props.name),
  value: props.value,
  disabled: isDisabled.value,
  'aria-controls': isParent.value ? group?.parent.controls : undefined,
  // `indeterminate` is a DOM property with no attribute, so the server HTML has no
  // `:indeterminate`.
  '.indeterminate': isIndeterminate.value,
  'data-indeterminate': isIndeterminate.value ? '' : undefined,
  ...attributes.value,
}));

watch(
  [element, () => (isParent.value ? undefined : props.value)],
  ([el, value], _, onCleanup) => {
    if (!el || !group || value === undefined) return;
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

function elementProps() {
  return mergeProps(ownProps.value, joinDescribedBy(attrs, field));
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
