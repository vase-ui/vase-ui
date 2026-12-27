<script setup lang="ts" generic="Value = any">
import {
  computed,
  mergeProps,
  nextTick,
  provide,
  shallowReactive,
  shallowRef,
  useAttrs,
} from 'vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { keepClickForChange } from '../common/checked';
import { useDeferredServerRender } from '../common/deferredServerRender';
import {
  byDocumentOrder,
  firstShown,
  isHiddenIn,
  useElement,
  type ElementSlotProps,
} from '../common/element';
import { useModel } from '../common/model';
import { fieldStateAttributes, joinDescribedBy } from '../field/control';
import { useFieldGroup } from '../field/group';
import { useInDisabledFieldset } from '../fieldset/part';
import { radioGroupKey, type GroupRadio } from './radio';
import type { RadioGroupEmits, RadioGroupProps, RadioGroupState } from './types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<RadioGroupProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
});
const emit = defineEmits<RadioGroupEmits<Value>>();
defineSlots<{
  default?(scope: { state: RadioGroupState }): unknown;
  element?(scope: ElementSlotProps<RadioGroupState>): unknown;
}>();

const attrs = useAttrs();
// The label and the messages of the field can come after the group.
useDeferredServerRender();
const { element, setElement } = useElement<HTMLDivElement>();
const inDisabledFieldset = useInDisabledFieldset(element);

const { value, setOwn, resetValue } = useModel<Value | undefined>(
  () => props.modelValue,
  props.modelValue !== undefined ? props.modelValue : props.defaultValue,
);
const radios = shallowReactive<GroupRadio[]>([]);
// The last reset that the group followed. Each radio of the group tells the group a reset.
let lastReset: Event | undefined;
const clicks = keepClickForChange();
// The radio that had the focus at a key press of an arrow with Ctrl, Alt or Meta, until the next
// task.
let modifiedArrowFrom: HTMLInputElement | undefined;

// The radio that has the focus. It keeps the tab stop when another radio becomes checked, so that
// Shift+Tab leaves the group.
const focused = shallowRef<EventTarget | null>(null);
// The focused radio, else the checked one, else the first enabled one. When CSS hides that radio, the
// first one that shows, as in a native group (test/measurements/radio.test.ts).
const tabStop = computed(() => {
  const enabled = radios.filter((radio) => !radio.disabled);
  enabled.sort((a, b) => byDocumentOrder(a.element, b.element));
  const first =
    enabled.find((radio) => radio.element === focused.value) ??
    enabled.find((radio) => radio.value === value.value);
  const inTurn = first ? [first, ...enabled] : enabled;
  return firstShown(inTurn, (radio) => radio.element, element.value);
});
const { field, labelledBy, onFocusout } = useFieldGroup({
  element,
  disabled: () => isDisabled.value,
  ownDisabled: () => props.disabled || inDisabledFieldset.value,
  readOnly: () => props.readonly,
  name: () => props.name,
  inputs: () => radios.map((radio) => radio.element),
  // The focus goes to the tab stop, as the Tab key gives it.
  focusElement: () => tabStop.value?.element,
  // A form gets the value of the checked radio that is mounted, enabled and in that form, as the
  // form data has it.
  formValue: (form) =>
    radios.some(
      (radio) => radio.value === value.value && !radio.disabled && radio.element.form === form,
    )
      ? value.value
      : null,
  // The user picks a radio, so a group with no value is never dirty (BUG-1425).
  countsMissingAtLeave: true,
});
const isDisabled = computed<boolean>(
  () => props.disabled || !!field?.disabled || inDisabledFieldset.value,
);
const state = computed<RadioGroupState>(() => ({
  disabled: isDisabled.value,
  readonly: props.readonly,
  required: props.required,
  touched: field?.state.touched ?? false,
  dirty: field?.state.dirty ?? false,
  valid: field?.state.valid ?? null,
  filled: field?.state.filled ?? false,
}));

field?.watchValue(() => [value.value, value.value != null]);

provide(radioGroupKey, {
  get value() {
    return value.value;
  },
  get name() {
    return field?.name ?? props.name;
  },
  get form() {
    return props.form;
  },
  get disabled() {
    return isDisabled.value;
  },
  get readonly() {
    return props.readonly;
  },
  get required() {
    return props.required;
  },
  get tabStop() {
    return tabStop.value;
  },
  get checkedRadioDisabled() {
    return radios.some((radio) => radio.disabled && radio.value === value.value);
  },
  select: (next, event) => select(next as Value, event),
  onClick,
  onReset,
  addRadio(radio) {
    radios.push(radio);
    return () => radios.splice(radios.indexOf(radio), 1);
  },
});

defineExpose({ element });

function elementProps() {
  const on = (value: boolean) => (value ? 'true' : undefined);
  return mergeProps(
    {
      role: 'radiogroup',
      'aria-labelledby': labelledBy(attrs),
      // WAI-ARIA gives these states to a radio group, and CSS matches them.
      'aria-disabled': on(isDisabled.value),
      'aria-readonly': on(props.readonly),
      // A radio with `required` makes its group required.
      'aria-required': on(props.required || radios.some((radio) => radio.required)),
      'aria-invalid': on(state.value.valid === false),
      ...fieldStateAttributes(state.value),
      'data-invalid': undefined,
      onKeydown,
      onFocusin: (event: FocusEvent) => (focused.value = event.target),
      onFocusout: [() => (focused.value = null), onFocusout],
    },
    joinDescribedBy(attrs, field),
  );
}

function onClick(event: MouseEvent, readonly: boolean) {
  // The browser keeps the checked radio and fires no `change`.
  if (readonly) {
    event.preventDefault();
    return;
  }
  clicks.keep(event);
  // WebKit selects the next radio with a click at an arrow key with Ctrl, Alt or Meta, and
  // Chromium and Firefox do nothing. The focus goes back after the move of WebKit.
  const from = modifiedArrowFrom;
  if (!from) return;
  event.preventDefault();
  setTimeout(() => from.focus());
}

function select(next: Value, event: Event) {
  const details = createChangeEventDetails('none', clicks.eventOf(event));
  emit('valueChange', next, details);
  if (!details.isCanceled) {
    setOwn(next);
    emit('update:modelValue', next);
  }
  // The parent can refuse a controlled value. Its answer arrives with its next render.
  nextTick(() => {
    showValue();
    if (!details.isCanceled) field?.onEdit();
  });
}

// Vue writes `checked` only when it changes. After a refused or cancelled change, each radio must
// show the value again.
function showValue() {
  for (const radio of radios) radio.element.checked = radio.value === value.value;
}

function onReset(event: Event) {
  if (event === lastReset) return;
  lastReset = event;
  const reset = resetValue(props.defaultValue);
  if (value.value !== reset) {
    setOwn(reset);
    emit('update:modelValue', reset);
  }
  field?.onReset();
}

const steps: Record<string, 'next' | 'previous' | 'right' | 'left'> = {
  ArrowDown: 'next',
  ArrowUp: 'previous',
  ArrowRight: 'right',
  ArrowLeft: 'left',
};

// Browsers move the focus between native radios by their own rules: WebKit does not loop and
// does not follow the text direction, and radios with no name are no group in any browser.
function onKeydown(event: KeyboardEvent) {
  const step = steps[event.key];
  const current = radios.find((radio) => radio.element === event.target);
  if (!step || !current) return;
  // With Ctrl, Alt or Meta, the browser keeps its own shortcut.
  if (event.ctrlKey || event.altKey || event.metaKey) {
    modifiedArrowFrom = current.element;
    setTimeout(() => (modifiedArrowFrom = undefined));
    return;
  }
  event.preventDefault();
  const rtl = getComputedStyle(current.element).direction === 'rtl';
  const forward = step === 'next' || step === (rtl ? 'left' : 'right');
  const choices = radios.filter(
    (radio) => radio === current || (!radio.disabled && !isHiddenIn(radio.element, element.value)),
  );
  choices.sort((a, b) => byDocumentOrder(a.element, b.element));
  const index = choices.indexOf(current) + (forward ? 1 : -1);
  // `at(-1)` is the last radio.
  const next = choices.at(index % choices.length);
  if (!next) return;
  next.element.focus();
  // A click selects the radio as the browser does, and a read-only group prevents it.
  next.element.click();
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
