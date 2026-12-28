<script setup lang="ts">
import { computed, mergeProps, provide, shallowReactive, useAttrs, watch } from 'vue';
import type { ChangeEventDetails } from '../common/changeEventDetails';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { useFormReset } from '../common/formEvents';
import { useModel } from '../common/model';
import { register } from '../common/registry';
import { sameValue } from '../common/values';
import { fieldStateAttributes, fieldStateOf, givenAttributes } from '../field/control';
import { useFieldGroup } from '../field/group';
import { useInDisabledFieldset } from '../fieldset/part';
import { checkboxGroupKey, type GroupCheckbox } from './checkbox';
import type { CheckboxGroupEmits, CheckboxGroupProps, CheckboxGroupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  allValues: undefined,
});
const emit = defineEmits<CheckboxGroupEmits>();
defineSlots<{
  default?(scope: { state: CheckboxGroupState }): unknown;
  element?(scope: ElementSlotProps<CheckboxGroupState>): unknown;
}>();

const attrs = useAttrs();
// The label and the messages of the field can come after the group.
useDeferredServerRender();
const { element, setElement } = useElement<HTMLDivElement>();
const inDisabledFieldset = useInDisabledFieldset(element);

const { value, setOwn, resetValue } = useModel<readonly string[]>(
  () => (props.modelValue === undefined ? undefined : (props.modelValue ?? [])),
  [...(props.modelValue ?? props.defaultValue ?? [])],
);
const checkboxes = shallowReactive<GroupCheckbox[]>([]);
// The checked children that a press on the parent checkbox gives back: the last ones that did not
// come from such a press.
let selection: string[] = [];
// The last press on the parent checkbox: the checked children before it, the ones that it asked
// for, and the ones that the parent component made of them.
let lastPress: { from: string[]; asked: string[]; got?: string[] } | undefined;
// The checked children that the last press on a child asked for, until the group has them. The
// parent component can set them after a later press on the parent checkbox.
let ofChild: string[] | undefined;

const childValues = computed(() => props.allValues ?? []);
const inputs = computed(() =>
  checkboxes.filter(({ value }) => value !== undefined).map((checkbox) => checkbox.element),
);
const { field, labelledBy, onFocusout } = useFieldGroup({
  element,
  disabled: () => isDisabled.value,
  ownDisabled: () => props.disabled || inDisabledFieldset.value,
  readOnly: () => false,
  inputs: () => inputs.value,
  // A form gets the values of the checked checkboxes that are mounted, enabled and in that form,
  // as the form data has them.
  formValue: (form) =>
    value.value.filter((v: string) =>
      checkboxes.some(
        (checkbox) => checkbox.value === v && !checkbox.disabled && checkbox.element.form === form,
      ),
    ),
});
const isDisabled = computed<boolean>(
  () => props.disabled || !!field?.disabled || inDisabledFieldset.value,
);
const state = computed<CheckboxGroupState>(() => ({
  disabled: isDisabled.value,
  ...fieldStateOf(field),
}));
const checkedChildren = (values: readonly string[]) =>
  values.filter((v) => childValues.value.includes(v));
const parentChecked = computed(
  () => childValues.value.length > 0 && childValues.value.every((v) => value.value.includes(v)),
);

field?.watchValue(() => [[...value.value], value.value.length > 0]);

useFormReset(
  () => checkboxes.map((checkbox) => checkbox.element),
  () => {
    const reset = [...resetValue(props.defaultValue ?? [])];
    lastPress = undefined;
    ofChild = undefined;
    if (!sameValue(value.value, reset)) {
      setOwn(reset);
      emit('update:modelValue', [...reset]);
    }
    field?.onReset();
  },
);

watch(
  () => checkedChildren(value.value),
  (shown) => {
    if (!sameValue(shown, ofChild)) return;
    select(shown);
    ofChild = undefined;
  },
);

provide(checkboxGroupKey, {
  get value() {
    return value.value;
  },
  get disabled() {
    return isDisabled.value;
  },
  get hasAllValues() {
    return props.allValues !== undefined;
  },
  parent: {
    get checked() {
      return parentChecked.value;
    },
    get indeterminate() {
      return !parentChecked.value && childValues.value.some((v) => value.value.includes(v));
    },
    get controls() {
      const ids = childValues.value.flatMap((v) =>
        checkboxes.filter((checkbox) => checkbox.value === v).map((checkbox) => checkbox.id),
      );
      return ids.join(' ') || undefined;
    },
  },
  pressParent,
  pressChild(child, checked) {
    const others = value.value.filter((v: string) => v !== child);
    const next = checked ? [...others, child] : others;
    return {
      checked,
      change(details) {
        if (!change(next, details)) return false;
        lastPress = undefined;
        ofChild = checkedChildren(next);
        return true;
      },
    };
  },
  onEdit() {
    if (lastPress) lastPress.got = checkedChildren(value.value);
    field?.onEdit();
  },
  addCheckbox: (checkbox) => register(checkboxes, checkbox),
});

defineExpose({ element });

// The attributes of the state and then those of the developer, after those of the template.
function stateAndGiven() {
  return {
    ...fieldStateAttributes(state.value, isDisabled.value),
    ...givenAttributes(attrs, field),
  };
}

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    { role: 'group', 'aria-labelledby': labelledBy(), onFocusout },
    stateAndGiven(),
  );
}

/** Keeps `shown` as the selection. All children and no child are no selection to give back. */
function select(shown: string[]) {
  selection = childValues.value.every((v) => shown.includes(v)) ? [] : shown;
}

function pressParent(indeterminate: boolean) {
  const current: readonly string[] = value.value;
  const from = checkedChildren(current);
  if (!lastPress || !(sameValue(from, lastPress.asked) || sameValue(from, lastPress.got)))
    select(from);
  // A disabled child keeps its state.
  const keeps = (v: string) =>
    checkboxes.some((checkbox) => checkbox.value === v && checkbox.disabled);
  const all = childValues.value.filter((v) => !keeps(v) || from.includes(v));
  const none = from.filter(keeps);
  const given = [...none, ...checkedChildren(selection).filter((v) => !keeps(v))];
  // The group is at `target`, or the last press asked for it and the parent component made another
  // value of it.
  const isAt = (target: string[]) =>
    sameValue(from, target) ||
    (!!lastPress?.got &&
      sameValue(lastPress.asked, target) &&
      sameValue(lastPress.got, from) &&
      !sameValue(lastPress.got, lastPress.from));
  let next = all;
  if (isAt(all)) next = none;
  else if (isAt(none) && !indeterminate && !sameValue(given, none)) next = given;
  return {
    checked: childValues.value.every((v) => next.includes(v)),
    change(details: ChangeEventDetails<'none'>) {
      // A value that is not in `allValues` stays.
      const others = current.filter((v) => !childValues.value.includes(v));
      if (!change([...others, ...next], details)) return false;
      if (indeterminate && next === all) select(from);
      lastPress = { from, asked: next };
      return true;
    },
  };
}

function change(next: string[], details: ChangeEventDetails<'none'>) {
  emit('valueChange', next, details);
  if (details.isCanceled) return false;
  setOwn(next);
  emit('update:modelValue', next);
  return true;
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
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </component>
  <div
    v-else
    role="group"
    :aria-labelledby="labelledBy()"
    :onFocusout="onFocusout"
    v-bind="stateAndGiven()"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
