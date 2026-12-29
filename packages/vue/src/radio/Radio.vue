<script setup lang="ts" generic="Value = any">
import { computed, inject, mergeProps, useAttrs, watch } from 'vue';
import { createError } from '../common/createError';
import { useElement, type ElementSlotProps } from '../common/element';
import { sameIdentity } from '../common/values';
import {
  fieldStateAttributes,
  fieldStateOf,
  givenAttributes,
  useNativeControl,
} from '../field/control';
import { radioGroupKey } from '../radio-group/radio';
import type { RadioProps, RadioState } from './types';

defineOptions({ inheritAttrs: false });

const props = defineProps<RadioProps<Value>>();
defineSlots<{
  element?(scope: ElementSlotProps<RadioState>): unknown;
}>();

const group = injectGroup();
const attrs = useAttrs();
const { element, setElement } = useElement<HTMLInputElement>();
// The field is the field of the group, or the `Field.Item` around the radio.
const { field, elementId, isDisabled } = useNativeControl(element, {
  id: () => props.id,
  name: () => undefined,
  disabled: () => group.disabled || props.disabled,
  readOnly: () => isReadonly.value,
});
const checked = computed(() => sameIdentity(group.value, props.value));
const isReadonly = computed(() => group.readonly || props.readonly);
const state = computed<RadioState>(() => ({
  checked: checked.value,
  disabled: isDisabled.value,
  readonly: isReadonly.value,
  required: group.required || props.required,
  ...fieldStateOf(field),
}));

// WebKit gives no other radio of a named group the focus from the Tab key while the checked radio of
// the group is disabled. A disabled radio gives its form no entry.
const nameInForm = () => (isDisabled.value && checked.value ? undefined : group.name);
// A read-only radio is not validated. HTML counts a disabled checked radio in its group, so no radio
// of the group misses a value, also when that radio has no `name`.
const isRequired = () => state.value.required && !isReadonly.value && !group.checkedRadioDisabled;
// WAI-ARIA gives a radio no `aria-readonly`, and deprecates `aria-invalid` on it.
const dataReadonly = () => (isReadonly.value ? '' : undefined);

// One tab stop for the group, after the mount of its radios. Before the mount, the browser gives the
// tab stop to the checked radio of a named group.
function tabindex() {
  const { tabStop } = group;
  return tabStop && tabStop.element !== element.value ? -1 : undefined;
}

watch(
  element,
  (el, _, onCleanup) => {
    if (!el) return;
    onCleanup(
      group.addRadio({
        get value() {
          return props.value;
        },
        element: el,
        get disabled() {
          return isDisabled.value;
        },
        get required() {
          return props.required;
        },
      }),
    );
  },
  { flush: 'post' },
);

defineExpose({ element });

// The attributes of the field and then those of the developer, after those of the template.
function fieldAndGiven() {
  return {
    // `:checked` matches a filled radio.
    ...(field && { ...fieldStateAttributes(field.state), 'data-filled': undefined }),
    ...givenAttributes(attrs, field),
  };
}

// The attributes of the template, for the `element` slot.
function elementProps() {
  return mergeProps(
    {
      type: 'radio',
      id: elementId.value,
      name: nameInForm(),
      form: group.form,
      value: props.value,
      checked: checked.value,
      required: isRequired(),
      disabled: isDisabled.value,
      tabindex: tabindex(),
      'data-readonly': dataReadonly(),
      onClick,
      onChange,
    },
    fieldAndGiven(),
  );
}

function injectGroup() {
  const group = inject(radioGroupKey, null);
  if (!group) {
    throw createError(52);
  }
  return group;
}

function onClick(event: MouseEvent) {
  group.onClick(event, isReadonly.value);
}

function onChange(event: Event) {
  group.select(props.value, event);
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
    type="radio"
    :id="elementId"
    :name="nameInForm()"
    :form="group.form"
    :value="props.value"
    :checked="checked"
    :required="isRequired()"
    :disabled="isDisabled"
    :tabindex="tabindex()"
    :data-readonly="dataReadonly()"
    :onClick="onClick"
    :onChange="onChange"
    v-bind="fieldAndGiven()"
    :ref="setElement"
  />
</template>
