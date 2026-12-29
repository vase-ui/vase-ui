<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onScopeDispose,
  useAttrs,
  useId,
  type CSSProperties,
} from 'vue';
import { useElement, type ElementSlotProps } from '../common/element';
import { givenId } from '../common/id';
import { visuallyHiddenInput } from '../common/visuallyHidden';
import { fieldKey, givenAttributes } from '../field/control';
import { injectSlider, type SliderThumbEntry } from './root';
import type { SliderThumbProps, SliderThumbState } from './types';
import { percent, snap } from './values';

defineOptions({ inheritAttrs: false });

const props = defineProps<SliderThumbProps>();
const slots = defineSlots<{
  default?(scope: { state: SliderThumbState }): unknown;
  /**
   * Renders your element in place of the element of the thumb. Bind `props` with `v-bind` and
   * `elementRef` with `:ref`. Render the input in your element, or in another place, with
   * `v-bind="inputProps"` and `:ref="inputRef"`.
   */
  element?(
    scope: ElementSlotProps<SliderThumbState> & {
      inputProps: Record<string, unknown>;
      inputRef: (target: unknown) => void;
    },
  ): unknown;
}>();

// The attributes and the listeners of the developer that go to the input.
const INPUT_ATTRIBUTE =
  /^(?:aria-|tabindex$|autofocus$|on(?:Focus|Blur|Keydown)(?:Capture|Once|Passive)*$)/i;
const KEYS = new Set([
  'ArrowUp',
  'ArrowRight',
  'ArrowDown',
  'ArrowLeft',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);
const FOCUS_EVENTS = ['blur', 'focusout', 'focus', 'focusin'];

const slider = injectSlider('Thumb');
const field = inject(fieldKey, null);
const attrs = useAttrs();
const generatedId = useId();
const { element, setElement } = useElement<HTMLElement>();
const { element: input, setElement: setInput } = useElement<HTMLInputElement>();
// A key with Ctrl, Alt or Meta, until the next task.
let modifiedKey = false;

const entry: SliderThumbEntry = {
  get index() {
    return props.index;
  },
  get element() {
    return element.value;
  },
  get input() {
    return input.value;
  },
  get id() {
    // The `element` slot can give the input another `id`.
    return (slots.element && input.value?.id) || inputId.value;
  },
  get disabled() {
    return isDisabled.value;
  },
};
const unregister = slider.addThumb(entry);
onScopeDispose(unregister);

const valueIndex = computed(() => slider.thumbs.indexOf(entry));
const value = computed(() => slider.state.values[valueIndex.value]);
const isDisabled = computed(() => props.disabled || slider.state.disabled);
const inputId = computed(
  () =>
    givenId(props.id) ?? (slider.thumbs.find(Boolean) === entry ? slider.controlId : generatedId),
);
const state = computed<SliderThumbState>(() => ({ ...slider.state, disabled: isDisabled.value }));

const style = computed<CSSProperties>(() => {
  const { values, activeThumbIndex, orientation } = slider.state;
  const active = activeThumbIndex !== -1 && activeThumbIndex === valueIndex.value;
  const zIndex =
    values.length > 1
      ? active
        ? 2
        : slider.lastActive === entry
          ? 1
          : undefined
      : active
        ? 1
        : undefined;
  if (value.value === undefined) return { position: 'absolute', zIndex };
  // A percent of `translate` is of the size of the thumb, so an `edge` thumb stays in the track.
  const at = `${percent(value.value, slider.state)}%`;
  if (orientation === 'vertical') {
    return {
      position: 'absolute',
      bottom: at,
      left: '50%',
      translate: `-50% ${slider.edge ? at : '50%'}`,
      zIndex,
    };
  }
  const x = slider.edge ? (slider.rtl ? at : `-${at}`) : slider.rtl ? '50%' : '-50%';
  return { position: 'absolute', insetInlineStart: at, top: '50%', translate: `${x} -50%`, zIndex };
});

const inputStyle = computed<CSSProperties>(() => ({
  ...visuallyHiddenInput,
  // The input has the place and the size of the thumb.
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  writingMode: slider.state.orientation === 'vertical' ? 'vertical-lr' : undefined,
}));

defineExpose({
  element,
  /** The range input of the thumb, or `null` while it is not mounted. */
  input,
});

/** The attributes of the developer for the input, or those for the element. */
function givenTo(target: 'input' | 'element') {
  const entries = Object.entries(attrs);
  return Object.fromEntries(
    entries.filter(([name]) => INPUT_ATTRIBUTE.test(name) === (target === 'input')),
  );
}

const givenToInput = () => givenAttributes(givenTo('input'), field);
const dataDisabled = () => (isDisabled.value ? '' : undefined);
const ariaInvalid = () => (field?.state.valid === false ? 'true' : undefined);

// The attributes of the template, for `as` and the `element` slot.
function elementProps() {
  return mergeProps(
    { ...slider.attributes, 'data-disabled': dataDisabled(), style: style.value },
    givenTo('element'),
  );
}

// The attributes of the input of the template, for `as` and the `element` slot.
function inputProps() {
  return mergeProps(
    {
      type: 'range',
      id: inputId.value,
      name: slider.name,
      form: slider.form,
      min: slider.state.min,
      max: slider.state.max,
      step: slider.state.step,
      disabled: isDisabled.value,
      'aria-orientation': slider.state.orientation,
      'aria-valuetext': valueText(),
      'aria-invalid': ariaInvalid(),
      'aria-labelledby': slider.labelId,
      style: inputStyle.value,
      onFocus,
      onBlur,
      onInput,
      value: value.value,
    },
    givenToInput(),
    // After the listeners of the developer, so that `preventDefault()` there keeps the value, as
    // it does on a native range input.
    { onKeydown },
  );
}

function valueText() {
  if (value.value === undefined) return undefined;
  const text = slider.text(value.value);
  if (props.getAriaValueText) return props.getAriaValueText(text, value.value, valueIndex.value);
  return slider.hasFormat ? text : undefined;
}

function onFocus() {
  slider.onFocus(entry);
}

function onBlur(event: FocusEvent) {
  slider.onBlur(event);
}

function onInput(event: Event) {
  const target = event.currentTarget as HTMLInputElement;
  if (modifiedKey) {
    target.value = String(value.value);
    return;
  }
  slider.moveTo(valueIndex.value, target.valueAsNumber, 'input-change', event);
}

function onKeydown(event: KeyboardEvent) {
  if (!KEYS.has(event.key) || event.defaultPrevented) return;
  if (event.ctrlKey || event.altKey || event.metaKey) {
    // The shortcut of the browser stays. Chromium and WebKit also change a range input at an arrow
    // key with Ctrl, Alt or Meta, and Firefox does not, so the thumb refuses that change.
    modifiedKey = true;
    setTimeout(() => (modifiedKey = false));
    return;
  }
  event.preventDefault();
  const current = value.value;
  if (current === undefined) return;
  const grid = slider.state;
  let target: number;
  if (event.key === 'Home') target = grid.min;
  else if (event.key === 'End') target = grid.max;
  else {
    const rtl = slider.readDirection(event.currentTarget as Element);
    const up =
      event.key === 'ArrowUp' ||
      event.key === 'PageUp' ||
      event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const large = event.shiftKey || event.key === 'PageUp' || event.key === 'PageDown';
    // A large step off the grid goes on to the next value of the grid, so the thumb moves.
    const direction = up ? 1 : -1;
    target = snap(current + direction * (large ? slider.largeStep : grid.step), grid, direction);
  }
  if (slider.moveTo(valueIndex.value, target, 'keyboard', event)) {
    showFocusRing(event.currentTarget as HTMLInputElement);
  }
}

/**
 * Chromium and Firefox show no focus ring at a key after a press. A focus after a blur at a key has
 * the ring in each browser (`test/measurements/slider.test.ts`, ":focus-visible of the input after
 * a press"). The events of that blur and focus stop in the capture phase of the window, so the
 * listeners of the page do not get them.
 */
function showFocusRing(target: HTMLInputElement) {
  if (!target.matches(':focus:not(:focus-visible)')) return;
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- A focused input has a window.
  const view = target.ownerDocument.defaultView!;
  for (const type of FOCUS_EVENTS) view.addEventListener(type, stopEvent, true);
  target.blur();
  target.focus({ preventScroll: true });
  for (const type of FOCUS_EVENTS) view.removeEventListener(type, stopEvent, true);
}

function stopEvent(event: Event) {
  event.stopImmediatePropagation();
}
</script>

<template>
  <slot
    v-if="$slots.element"
    name="element"
    :props="elementProps()"
    :elementRef="setElement"
    :state="state"
    :inputProps="inputProps()"
    :inputRef="setInput"
  />
  <component :is="as" v-else-if="as" v-bind="elementProps()" :ref="setElement">
    <slot :state="state" />
    <input v-bind="inputProps()" :ref="setInput" />
  </component>
  <div
    v-else
    :data-orientation="slider.attributes['data-orientation']"
    :data-disabled="dataDisabled()"
    :data-valid="slider.attributes['data-valid']"
    :data-invalid="slider.attributes['data-invalid']"
    :data-touched="slider.attributes['data-touched']"
    :data-dirty="slider.attributes['data-dirty']"
    :data-dragging="slider.attributes['data-dragging']"
    :style="style"
    v-bind="givenTo('element')"
    :ref="setElement"
  >
    <slot :state="state" />
    <input
      type="range"
      :id="inputId"
      :name="slider.name"
      :form="slider.form"
      :min="slider.state.min"
      :max="slider.state.max"
      :step="slider.state.step"
      :disabled="isDisabled"
      :aria-orientation="slider.state.orientation"
      :aria-valuetext="valueText()"
      :aria-invalid="ariaInvalid()"
      :aria-labelledby="slider.labelId"
      :style="inputStyle"
      :onFocus="onFocus"
      :onBlur="onBlur"
      :onInput="onInput"
      :value="value"
      v-bind="givenToInput()"
      :onKeydown="onKeydown"
      :ref="setInput"
    />
  </div>
</template>
