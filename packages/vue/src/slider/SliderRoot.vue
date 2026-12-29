<script setup lang="ts" generic="Value extends number | readonly number[] = number">
// With no `modelValue` and no `defaultValue`, the value is `min`, so the default of `Value` is
// `number`.
import {
  computed,
  inject,
  mergeProps,
  nextTick,
  onMounted,
  provide,
  shallowReactive,
  shallowRef,
  useAttrs,
  useId,
  watch,
} from 'vue';
import { createChangeEventDetails } from '../common/changeEventDetails';
import { byDocumentOrder, useElement, type ElementSlotProps } from '../common/element';
import { useFormReset } from '../common/formEvents';
import { getNumberFormat } from '../common/formatNumber';
import { firstId } from '../common/id';
import { useModel } from '../common/model';
import { register, type Named } from '../common/registry';
import { warn } from '../common/warn';
import { fieldKey, fieldStateOf, givenAttributes, useFieldControl } from '../field/control';
import { fieldsetKey, useInDisabledFieldset } from '../fieldset/part';
import { useLocale } from '../locale-provider/part';
import { sliderKey, stateAttributes, type SliderThumbEntry } from './root';
import type {
  SliderRootChangeEventDetails,
  SliderRootChangeEventReason,
  SliderRootCommitEventDetails,
  SliderRootEmits,
  SliderRootProps,
  SliderRootState,
} from './types';
import { dragThumb, moveThumb, sameValues, shownValues } from './values';

type Emitted = Value extends number ? number : Value;

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SliderRootProps<Value>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  min: 0,
  max: 100,
  step: 1,
  largeStep: 10,
  minStepsBetweenValues: 0,
  thumbCollisionBehavior: 'push',
  thumbAlignment: 'center',
  orientation: 'horizontal',
});
const emit = defineEmits<SliderRootEmits<Value>>();
defineSlots<{
  default?(scope: { state: SliderRootState }): unknown;
  element?(scope: ElementSlotProps<SliderRootState>): unknown;
}>();

const attrs = useAttrs();
const field = inject(fieldKey, null);
const fieldset = inject(fieldsetKey, null);
const rootId = useId();
const { element, setElement } = useElement<HTMLDivElement>();
const inDisabledFieldset = useInDisabledFieldset(element);

const { value, setOwn, resetValue } = useModel<number | readonly number[]>(
  () => props.modelValue,
  props.modelValue !== undefined ? props.modelValue : (props.defaultValue ?? props.min),
);
const grid = computed(() => ({ min: props.min, max: props.max, step: props.step }));
const values = computed(() => shownValues(value.value, grid.value));
// Two values of the grid differ by a whole number of steps.
const distance = computed(() => props.step * Math.ceil(props.minStepsBetweenValues));
const textLocale = useLocale(() => props.locale);
const formatter = computed(() => getNumberFormat(textLocale.value, props.format));

// The thumbs in the order of `setup`, and the labels.
const entries = shallowReactive<SliderThumbEntry[]>([]);
const labels = shallowReactive<Named[]>([]);
const mounted = shallowRef(false);
const dragging = shallowRef(false);
const active = shallowRef<SliderThumbEntry>();
const lastActive = shallowRef<SliderThumbEntry>();
const elementRtl = shallowRef(false);
// The last accepted change of the press that is on.
let press: { change?: { value: Emitted; reason: 'track-press' | 'drag' } } | undefined;

/** The thumbs at the index of their values: the `index` prop, else the place of the thumb. */
const thumbs = computed(() => {
  const placed = entries.slice();
  // The server and the first render know only the order of `setup`.
  if (mounted.value) {
    placed.sort((a, b) => (a.element && b.element ? byDocumentOrder(a.element, b.element) : 0));
  }
  const byIndex: (SliderThumbEntry | undefined)[] = [];
  for (const [place, thumb] of placed.entries()) byIndex[thumb.index ?? place] ??= thumb;
  return byIndex;
});
const firstThumb = computed(() => thumbs.value.find(Boolean));
const isDisabled = computed(() => props.disabled || !!field?.disabled || inDisabledFieldset.value);
const labelId = computed(() => firstId(labels) ?? field?.labelId ?? fieldset?.legendId);
const rtl = computed(() => attrs.dir === 'rtl' || (attrs.dir !== 'ltr' && elementRtl.value));
const state = computed<SliderRootState>(() => {
  const thumb = active.value;
  return {
    disabled: isDisabled.value,
    dragging: dragging.value,
    orientation: props.orientation,
    activeThumbIndex: thumb ? thumbs.value.indexOf(thumb) : -1,
    values: values.value,
    min: props.min,
    max: props.max,
    step: props.step,
    minStepsBetweenValues: props.minStepsBetweenValues,
    ...fieldStateOf(field),
  };
});

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.max > props.min,
    (hasRange) => {
      if (!hasRange) {
        warn(
          'Slider `max` must be greater than `min`.',
          'With `max` at or below `min`, the slider has no range of values to choose from.',
          'Set `max` above `min`.',
        );
      }
    },
    { immediate: true },
  );
}

field?.watchValue(() => [asValue(values.value), true]);

// The form resets each input to the value that Vue wrote last, so the root writes no input.
useFormReset(
  () => entries.map((thumb) => thumb.input),
  () => {
    const reset = resetValue(props.defaultValue ?? props.min);
    if (!sameValues(value.value, reset)) {
      setOwn(reset);
      emit('update:modelValue', reset as Emitted);
    }
    field?.onReset();
  },
);

// A parent that adds or removes a value during a press makes its last change stale, so the end of
// the press commits only a later change.
watch(
  () => values.value.length,
  () => {
    if (press) press.change = undefined;
  },
);

// The input of the first thumb is the control of the field.
useFieldControl(
  field,
  () => firstThumb.value?.input,
  (input) => ({
    element: input,
    get id() {
      return firstThumb.value?.id ?? input.id;
    },
    get name() {
      return props.name;
    },
    get disabled() {
      return props.disabled || inDisabledFieldset.value;
    },
    readOnly: false,
    get inputs() {
      return thumbs.value.flatMap((thumb) => (thumb?.input ? [thumb.input] : []));
    },
  }),
);

onMounted(() => {
  mounted.value = true;
  if (element.value) readDirection(element.value);
});

const attributes = computed(() => stateAttributes(state.value));

provide(sliderKey, {
  get state() {
    return state.value;
  },
  get attributes() {
    return attributes.value;
  },
  get thumbs() {
    return thumbs.value;
  },
  get lastActive() {
    return lastActive.value;
  },
  get edge() {
    return props.thumbAlignment === 'edge';
  },
  get largeStep() {
    return props.largeStep;
  },
  get name() {
    return field?.name ?? props.name;
  },
  get form() {
    return props.form;
  },
  get controlId() {
    return field?.controlId ?? rootId;
  },
  get labelId() {
    return labelId.value;
  },
  get hasFormat() {
    return props.format !== undefined;
  },
  get rtl() {
    return rtl.value;
  },
  text: (number) => formatter.value.format(number),
  readDirection,
  addThumb: (thumb) => register(entries, thumb),
  addLabel: (label) => register(labels, label),
  moveTo(index, target, reason, event) {
    if (!(props.max > props.min) || values.value[index] === undefined) return false;
    const next = moveThumb(values.value, index, target, grid.value, distance.value);
    const accepted = change(next, index, reason, event);
    if (accepted === undefined) return false;
    // After a key during a press, the end of the press commits only a later change.
    if (press) press.change = undefined;
    emit('valueCommitted', accepted, { reason, event } as SliderRootCommitEventDetails);
    return true;
  },
  dragTo(index, target, reason, event) {
    if (!(props.max > props.min) || values.value[index] === undefined) return index;
    const moved = dragThumb(values.value, index, target, {
      grid: grid.value,
      distance: distance.value,
      behavior: props.thumbCollisionBehavior,
      disabled: values.value.map((_, at) => !!thumbs.value[at]?.disabled),
    });
    const accepted = change(moved.values, moved.index, reason, event);
    if (accepted === undefined) return index;
    if (press) press.change = { value: accepted, reason };
    return moved.index;
  },
  startPress() {
    press = {};
    dragging.value = true;
  },
  endPress(event) {
    const committed = press?.change;
    press = undefined;
    dragging.value = false;
    if (event && committed) {
      emit('valueCommitted', committed.value, { reason: committed.reason, event });
    }
  },
  onFocus(thumb) {
    active.value = thumb;
    lastActive.value = thumb;
    if (thumb.input) readDirection(thumb.input);
  },
  onBlur(event) {
    const input = event.target as HTMLInputElement;
    if (active.value?.input === input) active.value = undefined;
    // A move of the focus to another thumb is not a leave, also for an input in another place.
    if (!thumbs.value.some((thumb) => thumb?.input && thumb.input === event.relatedTarget)) {
      field?.onLeave(input);
    }
  },
});

defineExpose({ element });

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    {
      role: 'group',
      'aria-labelledby': labelId.value,
      ...attributes.value,
    },
    givenAttributes(attrs, null),
  );
}

function readDirection(target: Element) {
  elementRtl.value = getComputedStyle(target).direction === 'rtl';
  return elementRtl.value;
}

/** The value of an event: a number for a single slider, an array for a range. */
function asValue(next: readonly number[]) {
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- A single slider has one value.
  return (typeof value.value === 'number' ? next[0]! : next) as Emitted;
}

/** Emits a change of the user. Returns the new value, or `undefined` when nothing changed. */
function change(
  next: readonly number[],
  index: number,
  reason: SliderRootChangeEventReason,
  event: Event,
): Emitted | undefined {
  const nextValue = asValue(next);
  let accepted: Emitted | undefined;
  if (!sameValues(nextValue, value.value)) {
    const details = Object.assign(createChangeEventDetails(reason, event), {
      activeThumbIndex: index,
    }) as SliderRootChangeEventDetails;
    emit('valueChange', nextValue, details);
    if (!details.isCanceled) {
      setOwn(nextValue);
      emit('update:modelValue', nextValue);
      accepted = nextValue;
    }
  }
  // The parent can refuse a controlled value, and an input can hold a value that the slider
  // refused. Vue writes only a value that changed, so each input shows its value again.
  nextTick(() => {
    showValues();
    if (accepted !== undefined) field?.onEdit();
  });
  return accepted;
}

function showValues() {
  for (const [index, thumb] of thumbs.value.entries()) {
    const shown = values.value[index];
    if (thumb?.input && shown !== undefined) thumb.input.value = String(shown);
  }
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
    :aria-labelledby="labelId"
    :data-orientation="attributes['data-orientation']"
    :data-disabled="attributes['data-disabled']"
    :data-valid="attributes['data-valid']"
    :data-invalid="attributes['data-invalid']"
    :data-touched="attributes['data-touched']"
    :data-dirty="attributes['data-dirty']"
    :data-dragging="attributes['data-dragging']"
    v-bind="givenAttributes(attrs, null)"
    :ref="setElement"
  >
    <slot :state="state" />
  </div>
</template>
