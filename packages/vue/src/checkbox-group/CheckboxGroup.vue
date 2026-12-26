<script setup lang="ts">
import { computed, mergeProps, provide, shallowReactive, useAttrs } from 'vue';
import type { ChangeEventDetails } from '../common/changeEventDetails';
import { useDeferredServerRender } from '../common/deferredServerRender';
import { useElement, type ElementSlotProps } from '../common/element';
import { useModel } from '../common/model';
import { sameValue } from '../common/values';
import { fieldStateAttributes, joinDescribedBy } from '../field/control';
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
// The checked children that came from the last press on the parent checkbox: the ones that it asked
// for, and the ones that the parent component made of them.
let answers: string[][] = [];
// The last reset that the group followed. Each checkbox of the group tells the group a reset.
let lastReset: Event | undefined;

const childValues = computed(() => props.allValues ?? []);
const inputs = computed(() => checkboxes.map((checkbox) => checkbox.element));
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
  touched: field?.state.touched ?? false,
  dirty: field?.state.dirty ?? false,
  valid: field?.state.valid ?? null,
  filled: field?.state.filled ?? false,
}));
const checkedChildren = (values: readonly string[]) =>
  childValues.value.filter((v) => values.includes(v));
const parentChecked = computed(
  () => childValues.value.length > 0 && childValues.value.every((v) => value.value.includes(v)),
);

field?.watchValue(() => [[...value.value], value.value.length > 0]);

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
  nextOfParent,
  change,
  onEdit() {
    if (answers.length > 0) answers.push(checkedChildren(value.value));
    field?.onEdit();
  },
  onReset,
  addCheckbox(checkbox) {
    checkboxes.push(checkbox);
    return () => checkboxes.splice(checkboxes.indexOf(checkbox), 1);
  },
});

defineExpose({ element });

function elementProps() {
  return mergeProps(
    {
      role: 'group',
      'aria-labelledby': labelledBy(attrs),
      ...fieldStateAttributes(state.value, isDisabled.value),
      onFocusout,
    },
    joinDescribedBy(attrs, field),
  );
}

function nextOfParent() {
  const current: readonly string[] = value.value;
  const shown = checkedChildren(current);
  if (!answers.some((answer) => sameValue(answer, shown))) selection = shown;
  // A disabled child keeps its state.
  const keeps = (v: string) =>
    checkboxes.some((checkbox) => checkbox.value === v && checkbox.disabled);
  const all = (v: string) => current.includes(v) || !keeps(v);
  const none = (v: string) => current.includes(v) && keeps(v);
  const given = (v: string) => (keeps(v) ? current.includes(v) : selection.includes(v));
  const matches = (include: (v: string) => boolean) =>
    childValues.value.every((v) => include(v) === current.includes(v));
  const partial =
    childValues.value.some((v) => selection.includes(v)) &&
    !childValues.value.every((v) => selection.includes(v));
  // A selection that changes nothing does not count.
  const include = matches(all) ? none : matches(none) && partial && !matches(given) ? given : all;
  // A value that is not in `allValues` stays.
  const next = [
    ...current.filter((v) => !childValues.value.includes(v) || include(v)),
    ...childValues.value.filter((v) => include(v) && !current.includes(v)),
  ];
  return { value: next, checked: childValues.value.every((v) => next.includes(v)) };
}

function change(next: string[], details: ChangeEventDetails<'none'>, byChild: boolean) {
  emit('valueChange', next, details);
  if (details.isCanceled) return false;
  answers = byChild ? [] : [checkedChildren(next)];
  setOwn(next);
  emit('update:modelValue', next);
  return true;
}

function onReset(event: Event) {
  if (event === lastReset) return;
  lastReset = event;
  const reset = [...resetValue(props.defaultValue ?? [])];
  answers = [];
  if (!sameValue(value.value, reset)) {
    setOwn(reset);
    emit('update:modelValue', [...reset]);
  }
  field?.onReset();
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
  <div v-else v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
  </div>
</template>
